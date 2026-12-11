import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { TokenService } from "../src/auth/tokens.js";
import { openDatabase } from "../src/db/database.js";
import { SqliteAccountRepository, SqlitePasswordResetRepository } from "../src/db/sqlite-repositories.js";
import { LogMailer, type Mail } from "../src/mail/mailer.js";
import { AuthService, MAX_RESET_REQUESTS, RESET_TTL_MINUTES } from "../src/services/auth-service.js";
import { createTestApp } from "./helpers.js";

/** Forgot password: POST /auth/forgot-password and POST /auth/reset-password. */
const SECRET = Buffer.alloc(32, 7);
let clock = new Date("2026-12-11T09:00:00Z");
const now = () => clock;
beforeEach(() => { clock = new Date("2026-12-11T09:00:00Z"); });

function setup() {
  const mailer = new LogMailer(() => {});
  const app = createTestApp({ now, tokenSecret: SECRET, mailer, appUrl: "https://subs.example.com/" });
  return { app, mailer };
}
const flush = () => new Promise((r) => setTimeout(r, 0));
const tokenOf = (m: Mail) => /\?reset=([A-Za-z0-9_-]+)/.exec(m.text)![1]!;
const register = (app: ReturnType<typeof setup>["app"]) =>
  request(app).post("/auth/register").send({ email: "Furkan@Example.com", password: "old password 1" });

describe("forgot password", () => {
  it("answers 202 with no body whether or not the address has an account, and e-mails only real accounts", async () => {
    const { app, mailer } = setup();
    await register(app);
    const known = await request(app).post("/auth/forgot-password").set("Accept-Language", "tr-TR").send({ email: "furkan@EXAMPLE.com" });
    const unknown = await request(app).post("/auth/forgot-password").send({ email: "nobody@example.com" });
    expect([known.status, unknown.status]).toEqual([202, 202]);
    expect([known.text, unknown.text]).toEqual(["", ""]);
    await flush();
    expect(mailer.sent).toHaveLength(1);
    const m = mailer.sent[0]!;
    expect(m.to).toBe("Furkan@Example.com");
    expect(m.subject).toBe("Abonelik Takip Sistemi: şifre sıfırlama");
    expect(m.text).toMatch(/^https:\/\/subs\.example\.com\/\?reset=[A-Za-z0-9_-]{43}$/m);
    expect(m.text).toContain(`${RESET_TTL_MINUTES} dakika`);
  });

  it("needs no token, validates the address and limits e-mails per address", async () => {
    const { app, mailer } = setup();
    await register(app);
    const bad = await request(app).post("/auth/forgot-password").send({ email: "not-an-email" });
    expect(bad.status).toBe(400);
    expect(bad.body.code).toBe("INVALID_INPUT");
    expect((await request(app).post("/auth/forgot-password").send({ email: "a@example.com", extra: 1 })).status).toBe(400);
    for (let i = 0; i < MAX_RESET_REQUESTS + 2; i++) expect((await request(app).post("/auth/forgot-password").send({ email: "furkan@example.com" })).status).toBe(202);
    await flush();
    expect(mailer.sent).toHaveLength(MAX_RESET_REQUESTS);
    clock = new Date(clock.getTime() + 16 * 60_000);
    await request(app).post("/auth/forgot-password").send({ email: "furkan@example.com" });
    await flush();
    expect(mailer.sent).toHaveLength(MAX_RESET_REQUESTS + 1);
  });
});

describe("reset password", () => {
  async function linkFor(app: ReturnType<typeof setup>["app"], mailer: LogMailer) {
    await request(app).post("/auth/forgot-password").send({ email: "furkan@example.com" });
    await flush();
    return tokenOf(mailer.sent.at(-1)!);
  }

  it("sets the new password, signs in, and the old password and old sessions stop working", async () => {
    const { app, mailer } = setup();
    const old = (await register(app)).body.token as string;
    expect((await request(app).get("/auth/me").set("Authorization", `Bearer ${old}`)).status).toBe(200);
    const token = await linkFor(app, mailer);
    clock = new Date(clock.getTime() + 60_000);
    const res = await request(app).post("/auth/reset-password").send({ token, password: "new password 2" });
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("Furkan@Example.com");
    expect((await request(app).get("/auth/me").set("Authorization", `Bearer ${res.body.token}`)).status).toBe(200);
    expect((await request(app).get("/auth/me").set("Authorization", `Bearer ${old}`)).status).toBe(401);
    expect((await request(app).post("/auth/login").send({ email: "furkan@example.com", password: "old password 1" })).status).toBe(401);
    expect((await request(app).post("/auth/login").send({ email: "furkan@example.com", password: "new password 2" })).status).toBe(200);
  });

  it("a link works once, expires after 30 minutes, and older links stop working after a reset", async () => {
    const { app, mailer } = setup();
    await register(app);
    const first = await linkFor(app, mailer);
    const second = await linkFor(app, mailer);
    expect((await request(app).post("/auth/reset-password").send({ token: second, password: "new password 2" })).status).toBe(200);
    const again = await request(app).post("/auth/reset-password").set("Accept-Language", "tr-TR").send({ token: second, password: "new password 3" });
    expect(again.status).toBe(400);
    expect(again.body).toMatchObject({ code: "INVALID_RESET_TOKEN", title: "Geçersiz İstek" });
    expect((await request(app).post("/auth/reset-password").send({ token: first, password: "new password 3" })).body.code).toBe("INVALID_RESET_TOKEN");
    const late = await linkFor(app, mailer);
    clock = new Date(clock.getTime() + RESET_TTL_MINUTES * 60_000);
    expect((await request(app).post("/auth/reset-password").send({ token: late, password: "new password 3" })).body.code).toBe("INVALID_RESET_TOKEN");
    expect((await request(app).post("/auth/reset-password").send({ token: "x".repeat(43), password: "new password 3" })).body.code).toBe("INVALID_RESET_TOKEN");
  });

  it("validates the body: a token string and a new password of 8 to 128 characters", async () => {
    const { app } = setup();
    for (const short of ["short", "", "a".repeat(43) + "!"]) {
      const res = await request(app).post("/auth/reset-password").send({ token: short, password: "new password 2" });
      expect(res.status, short).toBe(400);
      expect(res.body.code, short).toBe("INVALID_RESET_TOKEN");
    }
    for (const body of [{}, { token: 5, password: "new password 2" }, { token: "short", password: "1234567" }, { token: "a".repeat(43), password: "1234567" }, { token: "a".repeat(43), password: "x".repeat(129) }, { token: "a".repeat(43), password: "new password 2", email: "a@b.co" }]) {
      const res = await request(app).post("/auth/reset-password").send(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(res.body.code).toBe("INVALID_INPUT");
    }
  });

  it("the database keeps only the SHA-256 of the token, never the token itself", async () => {
    const db = openDatabase(":memory:");
    const mailer = new LogMailer(() => {});
    const auth = new AuthService(new SqliteAccountRepository(db), new TokenService(SECRET, now), now, { mailer, resets: new SqlitePasswordResetRepository(db) });
    await auth.register("a@example.com", "old password 1");
    auth.requestPasswordReset("a@example.com", "en-US");
    await flush();
    const token = tokenOf(mailer.sent[0]!);
    const rows = db.prepare("SELECT * FROM password_resets").all() as { token_hash: string; expires_at: string; used_at: string | null }[];
    expect(rows).toHaveLength(1);
    expect(rows[0]!.token_hash).toBe(createHash("sha256").update(token).digest("hex"));
    expect(JSON.stringify(rows)).not.toContain(token);
    expect(rows[0]!.expires_at).toBe("2026-12-11T09:30:00.000Z");
    await auth.resetPassword(token, "new password 2");
    expect(db.prepare("SELECT COUNT(*) AS n FROM password_resets").get()).toEqual({ n: 0 });
    expect((db.prepare("SELECT password_changed_at FROM accounts").get() as { password_changed_at: string }).password_changed_at).toBe("2026-12-11T09:00:01.000Z") // the next whole second: tokens of 09:00:00 end too;
  });
});

describe("password reset edge cases (QA review of #139)", () => {
  it("rejects a session issued earlier in the same second, while the new session and a sign-in in that second work", async () => {
    clock = new Date("2026-12-11T09:00:00.100Z");
    const { app, mailer } = setup();
    const old = (await register(app)).body.token as string;
    await request(app).post("/auth/forgot-password").send({ email: "furkan@example.com" });
    await flush();
    clock = new Date("2026-12-11T09:00:00.600Z"); // same whole second as the old session
    const res = await request(app).post("/auth/reset-password").send({ token: tokenOf(mailer.sent[0]!), password: "new password 2" });
    expect(res.status).toBe(200);
    expect((await request(app).get("/subscriptions").set("Authorization", `Bearer ${old}`)).status).toBe(401);
    expect((await request(app).get("/subscriptions").set("Authorization", `Bearer ${res.body.token}`)).status).toBe(200);
    const login = await request(app).post("/auth/login").send({ email: "furkan@example.com", password: "new password 2" });
    expect((await request(app).get("/subscriptions").set("Authorization", `Bearer ${login.body.token}`)).status).toBe(200);
  });

  it("lets only one of two links used at the same moment set a password", async () => {
    const { app, mailer } = setup();
    await register(app);
    await request(app).post("/auth/forgot-password").send({ email: "furkan@example.com" });
    await request(app).post("/auth/forgot-password").send({ email: "furkan@example.com" });
    await flush();
    const [a, b] = mailer.sent.map(tokenOf);
    const results = await Promise.all([
      request(app).post("/auth/reset-password").send({ token: a, password: "password from a" }),
      request(app).post("/auth/reset-password").send({ token: b, password: "password from b" }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
    const winner = results[0]!.status === 200 ? "password from a" : "password from b";
    const loser = winner === "password from a" ? "password from b" : "password from a";
    expect((await request(app).post("/auth/login").send({ email: "furkan@example.com", password: winner })).status).toBe(200);
    expect((await request(app).post("/auth/login").send({ email: "furkan@example.com", password: loser })).status).toBe(401);
  });
});

describe("password reset timing windows (backend QA of d27d61b by Baran)", () => {
  /** AuthService on SQLite, as in production, with the test clock. */
  function service() {
    const db = openDatabase(":memory:");
    const mailer = new LogMailer(() => {});
    const tokens = new TokenService(SECRET, now);
    const accounts = new SqliteAccountRepository(db);
    const auth = new AuthService(accounts, tokens, now, { mailer, resets: new SqlitePasswordResetRepository(db) });
    /** Whether a session token still passes the Auth Filter's check (signature, expiry, password change). */
    const valid = (token: string) => {
      const c = tokens.claims(token);
      const changed = c && auth.passwordChangedAt(c.sub);
      return !!c && !(changed && c.iat < Math.floor(Date.parse(changed) / 1000));
    };
    const link = async (email = "a@example.com") => {
      auth.requestPasswordReset(email, "en-US");
      await flush();
      return tokenOf(mailer.sent.at(-1)!);
    };
    return { auth, valid, link, mailer };
  }

  it("A: a second reset in the same second ends the session the first reset gave out", async () => {
    const { auth, valid, link } = service();
    await auth.register("a@example.com", "old password 1");
    const [l1, l2] = [await link(), await link()];
    clock = new Date("2026-12-11T09:00:00.200Z");
    const first = await auth.resetPassword(l1, "first new pass").catch(() => undefined);
    // the first reset removed the other link, so ask for a fresh one in the same second
    expect(first).toBeDefined();
    await expect(auth.resetPassword(l2, "x".repeat(10))).rejects.toMatchObject({ code: "INVALID_RESET_TOKEN" });
    const l3 = await link();
    clock = new Date("2026-12-11T09:00:00.700Z");
    const second = await auth.resetPassword(l3, "second new pass");
    expect(valid(first!.token)).toBe(false);
    expect(valid(second.token)).toBe(true);
    expect(valid((await auth.login("a@example.com", "second new pass")).token)).toBe(true);
  });

  it("C: a link requested while the new password is being hashed does not outlive the reset", async () => {
    const { auth, link } = service();
    await auth.register("a@example.com", "old password 1");
    const l1 = await link();
    const pending = auth.resetPassword(l1, "new password 1"); // now hashing
    const during = await link();
    await pending;
    await expect(auth.resetPassword(during, "another pass 1")).rejects.toMatchObject({ code: "INVALID_RESET_TOKEN" });
  });

  it("E: a sign-in with the old password that overlaps a reset never leaves a working session", async () => {
    for (let run = 0; run < 12; run++) {
      const { auth, valid, link } = service();
      await auth.register("a@example.com", "old password 1");
      const l = await link();
      const [login] = await Promise.allSettled([
        auth.login("a@example.com", "old password 1"),
        run % 2 ? auth.resetPassword(l, "new password 1") : Promise.resolve().then(() => auth.resetPassword(l, "new password 1")),
      ]);
      if (login.status === "fulfilled") expect(valid(login.value.token), `run ${run}`).toBe(false);
      else expect(login.reason, `run ${run}`).toMatchObject({ code: "INVALID_CREDENTIALS" });
      await expect(auth.login("a@example.com", "old password 1")).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    }
  });
});
