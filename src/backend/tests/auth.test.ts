import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { hashPassword, verifyPassword } from "../src/auth/password.js";
import { TOKEN_ISSUER, TokenService } from "../src/auth/tokens.js";
import { openDatabase } from "../src/db/database.js";
import { SqliteAccountRepository } from "../src/db/sqlite-repositories.js";
import { EmailTakenError, InMemoryAccountRepository, type AccountRepository } from "../src/repository/account-repository.js";
import { AuthService, FAILED_LOGIN_WINDOW_MS, MAX_FAILED_LOGINS } from "../src/services/auth-service.js";
import { createTestApp } from "./helpers.js";

const SECRET = Buffer.alloc(32, 7);
let clock = new Date("2026-11-30T12:00:00Z");
const now = () => clock;
beforeEach(() => { clock = new Date("2026-11-30T12:00:00Z"); });

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const app = (o: Parameters<typeof createTestApp>[0] = {}) => createTestApp({ now, tokenSecret: SECRET, ...o });
const register = (a: ReturnType<typeof app>, email = "Furkan@Example.com", password = "correct horse 1", lang = "en-US") =>
  request(a).post("/auth/register").set("Accept-Language", lang).send({ email, password });
const login = (a: ReturnType<typeof app>, email = "furkan@example.com", password = "correct horse 1", lang = "en-US") =>
  request(a).post("/auth/login").set("Accept-Language", lang).send({ email, password });
const bearer = (t: string) => ({ Authorization: `Bearer ${t}` });

describe("passwords", () => {
  it("are stored as salted scrypt hashes and verified in constant time", async () => {
    const h1 = await hashPassword("secret password");
    const h2 = await hashPassword("secret password");
    expect(h1).toMatch(/^scrypt\$16384\$8\$1\$[\w-]+\$[\w-]+$/);
    expect(h1).not.toBe(h2); // random salt
    expect(h1).not.toContain("secret");
    expect(await verifyPassword("secret password", h1)).toBe(true);
    expect(await verifyPassword("secret passworD", h1)).toBe(false);
    expect(await verifyPassword("x", "bcrypt$1$2")).toBe(false);
  });
});

describe("session tokens", () => {
  const tokens = new TokenService(SECRET, now, 3600);

  it("are signed JWTs with issuer, subject and expiry", () => {
    const { token, expiresAt } = tokens.issue("usr_1");
    const [header, body] = token.split(".");
    expect(JSON.parse(Buffer.from(header!, "base64url").toString())).toEqual({ alg: "HS256", typ: "JWT" });
    expect(JSON.parse(Buffer.from(body!, "base64url").toString())).toEqual({ iss: TOKEN_ISSUER, sub: "usr_1", iat: 1796040000, exp: 1796043600 });
    expect(expiresAt).toBe("2026-11-30T13:00:00.000Z");
    expect(tokens.verify(token)).toBe("usr_1");
  });

  it("reject altered, foreign, expired and malformed tokens", () => {
    const { token } = tokens.issue("usr_1");
    const [h, b, s] = token.split(".");
    const forge = (claims: object) => `${h}.${b64(claims)}.${s}`;
    expect(tokens.verify(forge({ iss: TOKEN_ISSUER, sub: "usr_2", iat: 0, exp: 9e9 }))).toBeUndefined();
    expect(new TokenService(Buffer.alloc(32, 8), now).verify(token)).toBeUndefined();
    expect(tokens.verify(`${b64({ alg: "none", typ: "JWT" })}.${b}.`)).toBeUndefined();
    expect(tokens.verify(`${h}.${b}`)).toBeUndefined();
    expect(tokens.verify("test-token-user-1")).toBeUndefined();
    const signed = (claims: object | string) => {
      const t = new TokenService(SECRET, now) as unknown as { sign(body: string): string };
      const body = `${h}.${typeof claims === "string" ? Buffer.from(claims).toString("base64url") : b64(claims)}`;
      return `${body}.${t.sign(body)}`;
    };
    expect(tokens.verify(signed({ iss: "other", sub: "usr_1", exp: 9e9 }))).toBeUndefined();
    expect(tokens.verify(signed({ iss: TOKEN_ISSUER, sub: "", exp: 9e9 }))).toBeUndefined();
    expect(tokens.verify(signed({ iss: TOKEN_ISSUER, sub: "usr_1" }))).toBeUndefined();
    expect(tokens.verify(signed("not json"))).toBeUndefined();
    expect(tokens.verify(signed({ iss: TOKEN_ISSUER, sub: "usr_1", exp: 9e9 }))).toBe("usr_1");
    clock = new Date("2026-11-30T13:00:00Z");
    expect(tokens.verify(token)).toBeUndefined();
  });

  it("need a secret of at least 32 bytes", () => {
    expect(() => new TokenService(Buffer.alloc(31))).toThrow(/32 bytes/);
  });
});

describe("sign-up and sign-in API", () => {
  it("creates an account and signs the user in at once", async () => {
    const a = app();
    const r = await register(a);
    expect(r.status).toBe(201);
    expect(r.body).toEqual({ token: expect.any(String), expiresAt: "2026-12-07T12:00:00.000Z", user: { id: expect.stringMatching(/^usr_[0-9a-f-]{36}$/), email: "Furkan@Example.com" } });
    expect(JSON.stringify(r.body)).not.toContain("correct horse");
    const me = await request(a).get("/auth/me").set(bearer(r.body.token));
    expect(me.body).toEqual({ id: r.body.user.id, email: "Furkan@Example.com" });
  });

  it("refuses a second account with the same e-mail in any case", async () => {
    const a = app();
    await register(a);
    const r = await register(a, " furkan@EXAMPLE.com ", "another password", "tr-TR");
    expect([r.status, r.body.code, r.body.detail]).toEqual([409, "EMAIL_TAKEN", "Bu e-posta adresiyle bir hesap zaten var."]);
  });

  it("validates e-mail and password with a localized 400", async () => {
    const a = app();
    for (const body of [{ email: "nope", password: "12345678" }, { email: "a@b.co", password: "1234567" }, { email: "a@b.co", password: "x".repeat(129) },
      { email: "a@b.co" }, { email: 5, password: "12345678" }, { email: "a@b.co", password: "12345678", admin: true }, ["a@b.co"]]) {
      const r = await request(a).post("/auth/register").set("Accept-Language", "tr-TR").send(body as object);
      expect(r.status).toBe(400);
      expect(r.body.code).toBe("INVALID_INPUT");
    }
    const r = await request(a).post("/auth/login").set("Accept-Language", "tr-TR").send({ email: "nope", password: "12345678" });
    expect(r.body.detail).toBe("Geçerli bir e-posta adresi ve 8 ile 128 karakter arasında bir şifre girin.");
    const bad = await request(a).post("/auth/login").set("Content-Type", "application/json").send("{oops");
    expect([bad.status, bad.body.code]).toEqual([400, "INVALID_INPUT"]);
    expect((await request(a).post("/auth/login").set("Accept-Language", "de-DE").send({})).body.detail).toBe("Supported languages are tr-TR and en-US.");
  });

  it("signs in with the right password only; unknown e-mail and wrong password look the same", async () => {
    const a = app();
    const id = (await register(a)).body.user.id;
    const ok = await login(a, "FURKAN@example.com");
    expect([ok.status, ok.body.user]).toEqual([200, { id, email: "Furkan@Example.com" }]);
    const wrong = await login(a, "furkan@example.com", "wrong password");
    const unknown = await login(a, "nobody@example.com", "wrong password");
    expect([wrong.status, wrong.body]).toEqual([401, { type: "about:blank", title: "Unauthorized", status: 401, code: "INVALID_CREDENTIALS", detail: "The e-mail address or password is incorrect." }]);
    expect(unknown.body).toEqual(wrong.body);
    expect(wrong.headers["www-authenticate"]).toBeUndefined();
  });

  it("blocks an e-mail after 5 failed sign-ins for 15 minutes, then allows it again", async () => {
    const a = app();
    await register(a);
    for (let i = 0; i < MAX_FAILED_LOGINS; i++) expect((await login(a, "furkan@example.com", "wrong password")).status).toBe(401);
    const blocked = await login(a, "furkan@example.com", "correct horse 1", "tr-TR");
    expect([blocked.status, blocked.body.code, blocked.body.title]).toEqual([429, "TOO_MANY_ATTEMPTS", "Çok Fazla İstek"]);
    expect((await login(a, "other@example.com", "wrong password")).status).toBe(401); // other addresses are not affected
    clock = new Date(clock.getTime() + FAILED_LOGIN_WINDOW_MS);
    expect((await login(a)).status).toBe(200);
    expect((await login(a, "furkan@example.com", "wrong password")).status).toBe(401); // counter was reset by the success
  });

  it("keeps each account's data separate", async () => {
    const a = app();
    const t1 = (await register(a, "one@example.com")).body.token;
    const t2 = (await register(a, "two@example.com")).body.token;
    const sub = { name: "Spotify", price: 59.99, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z" };
    const created = await request(a).post("/subscriptions").set(bearer(t1)).send(sub);
    expect(created.status).toBe(201);
    expect((await request(a).get("/subscriptions").set(bearer(t2))).body).toEqual([]);
    expect((await request(a).get(`/subscriptions/${created.body.id}`).set(bearer(t2))).status).toBe(404);
    expect((await request(a).post("/subscriptions").set(bearer(t2)).send(sub)).status).toBe(201); // same name, other user
    expect((await request(a).get("/subscriptions").set(bearer(t1))).body).toHaveLength(1);
  });

  it("accepts the test tokens only while they are enabled", async () => {
    const on = app();
    expect((await request(on).get("/auth/me").set(bearer("test-token-user-1"))).body).toEqual({ id: "user-1", email: null });
    const off = app({ testTokens: false });
    const r = await request(off).get("/subscriptions").set(bearer("test-token-user-1"));
    expect([r.status, r.body.code, r.headers["www-authenticate"]]).toEqual([401, "UNAUTHORIZED", "Bearer"]);
    const token = (await register(off)).body.token;
    expect((await request(off).get("/subscriptions").set(bearer(token))).status).toBe(200);
  });

  it("rejects a token of another server and an expired token", async () => {
    const token = (await register(app())).body.token;
    expect((await request(app({ tokenSecret: Buffer.alloc(32, 9) })).get("/auth/me").set(bearer(token))).status).toBe(401);
    const a = app();
    const t = (await register(a)).body.token;
    clock = new Date("2026-12-07T12:00:00Z");
    expect((await request(a).get("/auth/me").set(bearer(t))).status).toBe(401);
  });

  it("rejects a valid token whose account no longer exists (e.g. the server restarted with an empty database)", async () => {
    const before = app();
    const token = (await register(before)).body.token;
    const sub = await request(before).post("/subscriptions").set(bearer(token)).set("Accept-Language", "en-US")
      .send({ name: "Netflix", price: 199.99, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-20T00:00:00.000Z" });
    expect(sub.status).toBe(201);
    // Same secret, empty store: the signature still checks out, but the account is gone.
    const after = app();
    for (const r of [
      await request(after).get("/auth/me").set(bearer(token)),
      await request(after).get("/subscriptions").set(bearer(token)),
      await request(after).patch(`/subscriptions/${sub.body.id}`).set(bearer(token)).send({ status: "PAUSED" }),
    ]) expect([r.status, r.body.code]).toEqual([401, "UNAUTHORIZED"]);
    // The frontend answers this 401 with the sign-in screen; a new account works as usual.
    const fresh = (await register(after)).body.token;
    expect((await request(after).get("/subscriptions").set(bearer(fresh))).status).toBe(200);
    // The test tokens stay accepted while they are enabled (they have no account row).
    expect((await request(after).get("/subscriptions").set(bearer("test-token-user-1"))).status).toBe(200);
  });

  it("works without a configured secret (random per start)", async () => {
    const a = createApp();
    const r = await request(a).post("/auth/register").send({ email: "a@example.com", password: "12345678" });
    expect((await request(a).get("/auth/me").set(bearer(r.body.token))).body.email).toBe("a@example.com");
  });
});

describe("account stores", () => {
  const account = (email: string, userId = `usr_${email}`) => ({ userId, email, passwordHash: "h", createdAt: "2026-11-30T12:00:00.000Z" });

  it("in memory and in SQLite behave the same", () => {
    for (const repo of [new InMemoryAccountRepository(), new SqliteAccountRepository(openDatabase(":memory:"))] as AccountRepository[]) {
      repo.create(account("A@Example.com"));
      expect(repo.findByEmail("a@example.COM")).toEqual(account("A@Example.com"));
      expect(repo.findByUserId("usr_A@Example.com")?.email).toBe("A@Example.com");
      expect(repo.findByEmail("b@example.com")).toBeUndefined();
      expect(repo.findByUserId("nobody")).toBeUndefined();
      expect(() => repo.create(account("a@EXAMPLE.com", "usr_other"))).toThrow(EmailTakenError);
    }
  });

  it("SQLite keeps accounts in the accounts table with a user row", () => {
    const db = openDatabase(":memory:");
    new SqliteAccountRepository(db).create(account("a@example.com", "usr_1"));
    expect(db.prepare("SELECT id FROM users").all()).toEqual([{ id: "usr_1" }]);
    expect(db.prepare("SELECT email_key FROM accounts").get()).toEqual({ email_key: "a@example.com" });
    expect(() => db.prepare("INSERT INTO accounts (user_id, email, email_key, password_hash, created_at) VALUES ('usr_x', 'a', 'k', 'h', 'now')").run()).toThrow(/CHECK|FOREIGN/);
  });

  it("SQLite passes on errors other than a duplicate e-mail", () => {
    const db = openDatabase(":memory:");
    db.close();
    expect(() => new SqliteAccountRepository(db).create(account("a@example.com"))).toThrow();
    expect(() => new SqliteAccountRepository(db).create(account("a@example.com"))).not.toThrow(EmailTakenError);
  });

  it("two sign-ups with the same e-mail at the same time give one account and one 409", async () => {
    const repo = new InMemoryAccountRepository();
    const service = new AuthService(repo, new TokenService(SECRET, now), now);
    const results = await Promise.allSettled([service.register("a@example.com", "12345678"), service.register("A@example.com", "12345678")]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect((results.find((r) => r.status === "rejected") as PromiseRejectedResult).reason.code).toBe("EMAIL_TAKEN");
    const failing = new AuthService({ findByEmail: () => undefined, findByUserId: () => undefined, create: () => { throw new Error("disk full"); }, updatePassword: () => {} }, new TokenService(SECRET), now);
    await expect(failing.register("a@example.com", "12345678")).rejects.toThrow("disk full");
  });
});
