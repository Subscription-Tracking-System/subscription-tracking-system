import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { TokenService } from "../src/auth/tokens.js";
import { TokenAuth } from "../src/http/auth.js";
import { LogMailer, type Mail } from "../src/mail/mailer.js";
import { InMemoryAccountRepository } from "../src/repository/account-repository.js";
import { AuthService } from "../src/services/auth-service.js";
import { createTestApp } from "./helpers.js";

/**
 * Independent backend QA of the code review findings on #139 (password reset).
 * Findings: (A) two resets in the same second, (B) two resets at the same time,
 * (C) a new link created while the password is being hashed, (D) the reset steps are separate operations,
 * (E) a sign-in with the old password that finishes after the reset.
 */
const SECRET = Buffer.alloc(32, 7);
let clock = new Date("2026-12-11T09:00:00.100Z");
const now = () => clock;
beforeEach(() => { clock = new Date("2026-12-11T09:00:00.100Z"); });

const flush = () => new Promise((r) => setTimeout(r, 0));
const tokenOf = (m: Mail) => /\?reset=([A-Za-z0-9_-]+)/.exec(m.text)![1]!;
const EMAIL = "qa@example.com";

function setup() {
  const mailer = new LogMailer(() => {});
  const app = createTestApp({ now, tokenSecret: SECRET, mailer, appUrl: "https://subs.example.com/" });
  return { app, mailer };
}
const me = (app: ReturnType<typeof setup>["app"], token: string) => request(app).get("/auth/me").set("Authorization", `Bearer ${token}`);
async function newLink(app: ReturnType<typeof setup>["app"], mailer: LogMailer) {
  await request(app).post("/auth/forgot-password").send({ email: EMAIL });
  await flush();
  return tokenOf(mailer.sent.at(-1)!);
}

describe("QA #139 (A): two resets in the same second", () => {
  it("the session created by the first reset is rejected after the second reset", async () => {
    const { app, mailer } = setup();
    await request(app).post("/auth/register").send({ email: EMAIL, password: "old password 1" });
    const first = await request(app).post("/auth/reset-password").send({ token: await newLink(app, mailer), password: "password two 2" });
    expect(first.status).toBe(200);
    const sessionAfterFirst = first.body.token as string;
    expect((await me(app, sessionAfterFirst)).status).toBe(200);
    // Same whole second (the clock did not move): a second reset.
    const second = await request(app).post("/auth/reset-password").send({ token: await newLink(app, mailer), password: "password three 3" });
    expect(second.status).toBe(200);
    expect((await me(app, sessionAfterFirst)).status, "session of the first reset after the second reset").toBe(401);
    expect((await me(app, second.body.token)).status).toBe(200);
  });

  it("the same holds when the clock moves by a few milliseconds inside the second", async () => {
    const { app, mailer } = setup();
    await request(app).post("/auth/register").send({ email: EMAIL, password: "old password 1" });
    const first = await request(app).post("/auth/reset-password").send({ token: await newLink(app, mailer), password: "password two 2" });
    clock = new Date("2026-12-11T09:00:00.900Z");
    const second = await request(app).post("/auth/reset-password").send({ token: await newLink(app, mailer), password: "password three 3" });
    expect(second.status).toBe(200);
    expect((await me(app, first.body.token)).status).toBe(401);
  });

  it("control: resets in different seconds do invalidate the earlier session", async () => {
    const { app, mailer } = setup();
    await request(app).post("/auth/register").send({ email: EMAIL, password: "old password 1" });
    const first = await request(app).post("/auth/reset-password").send({ token: await newLink(app, mailer), password: "password two 2" });
    clock = new Date("2026-12-11T09:00:05.000Z");
    const second = await request(app).post("/auth/reset-password").send({ token: await newLink(app, mailer), password: "password three 3" });
    expect(second.status).toBe(200);
    expect((await me(app, first.body.token)).status).toBe(401);
  });
});

describe("QA #139 (B): two resets at the same time", () => {
  it("the same link used twice at once sets only one password", async () => {
    const { app, mailer } = setup();
    await request(app).post("/auth/register").send({ email: EMAIL, password: "old password 1" });
    const token = await newLink(app, mailer);
    const results = await Promise.all([
      request(app).post("/auth/reset-password").send({ token, password: "password from a" }),
      request(app).post("/auth/reset-password").send({ token, password: "password from b" }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
  });

  it("two different open links used at once set only one password", async () => {
    const { app, mailer } = setup();
    await request(app).post("/auth/register").send({ email: EMAIL, password: "old password 1" });
    await request(app).post("/auth/forgot-password").send({ email: EMAIL });
    await request(app).post("/auth/forgot-password").send({ email: EMAIL });
    await flush();
    const [a, b] = mailer.sent.map(tokenOf);
    const results = await Promise.all([
      request(app).post("/auth/reset-password").send({ token: a, password: "password from a" }),
      request(app).post("/auth/reset-password").send({ token: b, password: "password from b" }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
  });
});

/** Service level: lets the test act while the password is being hashed. */
function service() {
  const mailer = new LogMailer(() => {});
  const accounts = new InMemoryAccountRepository();
  const tokens = new TokenService(SECRET, now);
  const auth = new AuthService(accounts, tokens, now, { mailer });
  const gate = new TokenAuth(tokens, false, (id) => auth.sessionAccount(id));
  return { auth, mailer, accounts, gate };
}

describe("QA #139 (C): a new link created while the password is being hashed", () => {
  it("does not stay valid after the reset that was running", async () => {
    const { auth, mailer } = service();
    await auth.register(EMAIL, "old password 1");
    auth.requestPasswordReset(EMAIL, "en-US");
    await flush();
    const running = auth.resetPassword(tokenOf(mailer.sent[0]!), "password two 2"); // runs up to the hash
    clock = new Date(clock.getTime() + 1); // not the same rate-limit slot problem, just a new moment
    auth.requestPasswordReset(EMAIL, "en-US"); // a new link is created during the hash
    await flush();
    await running;
    const late = tokenOf(mailer.sent[1]!);
    await expect(auth.resetPassword(late, "password three 3"), "a link created during the hash").rejects.toMatchObject({ code: "INVALID_RESET_TOKEN" });
  });
});

describe("QA #139 (D): the reset steps are separate operations", () => {
  it("a failed password update leaves no half-applied state (old password and old sessions still work)", async () => {
    const { auth, mailer, accounts, gate } = service();
    const registered = await auth.register(EMAIL, "old password 1");
    auth.requestPasswordReset(EMAIL, "en-US");
    await flush();
    const token = tokenOf(mailer.sent[0]!);
    const real = accounts.updatePassword.bind(accounts);
    accounts.updatePassword = () => { throw new Error("disk full"); };
    await expect(auth.resetPassword(token, "password two 2")).rejects.toThrow("disk full");
    accounts.updatePassword = real;
    expect(gate.resolveUser(registered.token)).toBe(registered.user.id);
    await expect(auth.login(EMAIL, "old password 1")).resolves.toBeTruthy();
    await expect(auth.login(EMAIL, "password two 2")).rejects.toBeTruthy();
  });

  it("records: after that failure the link is used up and a new link is needed (availability, not security)", async () => {
    const { auth, mailer, accounts } = service();
    await auth.register(EMAIL, "old password 1");
    auth.requestPasswordReset(EMAIL, "en-US");
    await flush();
    const token = tokenOf(mailer.sent[0]!);
    const real = accounts.updatePassword.bind(accounts);
    accounts.updatePassword = () => { throw new Error("disk full"); };
    await expect(auth.resetPassword(token, "password two 2")).rejects.toThrow();
    accounts.updatePassword = real;
    await expect(auth.resetPassword(token, "password two 2")).rejects.toMatchObject({ code: "INVALID_RESET_TOKEN" });
  });
});

describe("QA #139 (E): a sign-in with the old password that finishes after the reset", () => {
  it("does not give a session that survives the reset", async () => {
    const { auth, mailer, gate } = service();
    await auth.register(EMAIL, "old password 1");
    auth.requestPasswordReset(EMAIL, "en-US");
    await flush();
    const reset = auth.resetPassword(tokenOf(mailer.sent[0]!), "password two 2"); // starts hashing first
    const login = auth.login(EMAIL, "old password 1").then((r) => r, () => undefined); // old password, started during the hash
    await reset;
    const result = await login;
    if (result) expect(gate.resolveUser(result.token), "session from an old-password sign-in that overlapped the reset").toBeUndefined();
  });
});
