import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { BREVO_URL, BrevoMailer, LogMailer, SmtpMailer, createMailer, describeMailer, parseFrom } from "../src/mail/mailer.js";
import { createTestApp } from "./helpers.js";

/**
 * E-mails on the live site. Render's free web services block outbound SMTP (ports 25, 465, 587), so password
 * reset and reminder e-mails could not be delivered there with SMTP_URL. BrevoMailer sends them through the
 * Brevo e-mail API over HTTPS instead (BREVO_API_KEY).
 */
const KEY = "xkeysib-test-key-not-real";
const phrase = "old password 1"; // sign-up phrase for the test accounts
type Call = { url: string; init: RequestInit };

function fakeBrevo(status = 201, body: unknown = { messageId: "<m1@smtp-relay.mailin.fr>" }) {
  const calls: Call[] = [];
  const post = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }) as unknown as typeof fetch;
  return { post, calls };
}
const json = (c: Call) => JSON.parse(String(c.init.body)) as Record<string, unknown>;

describe("BrevoMailer", () => {
  it("posts one transactional e-mail to the Brevo API with the key in the api-key header", async () => {
    const { post, calls } = fakeBrevo();
    await new BrevoMailer(KEY, "Team 5 <team5@example.com>", post).send({ to: "user@example.com", subject: "Reset", text: "Open this link" });

    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(calls[0]!.url).toBe(BREVO_URL);
    expect(calls[0]!.init.method).toBe("POST");
    expect(calls[0]!.init.headers).toMatchObject({ "api-key": KEY, "content-type": "application/json" });
    expect(calls[0]!.init.signal).toBeInstanceOf(AbortSignal);
    expect(json(calls[0]!)).toEqual({
      sender: { name: "Team 5", email: "team5@example.com" },
      to: [{ email: "user@example.com" }],
      subject: "Reset",
      textContent: "Open this link",
    });
  });

  it("counts as real delivery for the API (transport smtp), like an SMTP server", () => {
    expect(new BrevoMailer(KEY, "a@example.com").transport).toBe("smtp");
  });

  it("fails with the status and Brevo's message, but never with the API key", async () => {
    const { post } = fakeBrevo(400, { code: "invalid_parameter", message: "sender is not valid" });
    const err = await new BrevoMailer(KEY, "a@example.com", post).send({ to: "u@example.com", subject: "S", text: "T" }).catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toBe("Brevo e-mail API answered 400: sender is not valid");
    expect((err as Error).message).not.toContain(KEY);

    // An answer without a JSON body still gives the status.
    const html = (async () => new Response("<html>", { status: 401 })) as typeof fetch;
    const err2 = await new BrevoMailer(KEY, "a@example.com", html).send({ to: "u@example.com", subject: "S", text: "T" }).catch((e: Error) => e);
    expect((err2 as Error).message).toBe("Brevo e-mail API answered 401");
  });

  it("fails when the network request fails", async () => {
    const post = (async () => { throw new TypeError("fetch failed"); }) as typeof fetch;
    await expect(new BrevoMailer(KEY, "a@example.com", post).send({ to: "u@example.com", subject: "S", text: "T" })).rejects.toThrow("fetch failed");
  });
});

describe("parseFrom", () => {
  it.each([
    ["Team 5 <t5@example.com>", { name: "Team 5", email: "t5@example.com" }],
    ['"Abonelik Takip" <no-reply@example.com>', { name: "Abonelik Takip", email: "no-reply@example.com" }],
    ["  <t5@example.com> ", { email: "t5@example.com" }],
    ["t5@example.com", { email: "t5@example.com" }],
    ["Furkan Uğurlu <furkan@example.com>", { name: "Furkan Uğurlu", email: "furkan@example.com" }],
  ])("%s", (from, expected) => {
    expect(parseFrom(from)).toEqual(expected);
  });
});

describe("createMailer", () => {
  it("prefers BREVO_API_KEY, then SMTP_URL, then the log", () => {
    expect(createMailer({ brevoApiKey: KEY, smtpUrl: "smtp://mailpit:1025", mailFrom: "a@example.com" })).toBeInstanceOf(BrevoMailer);
    expect(createMailer({ smtpUrl: "smtp://mailpit:1025", mailFrom: "a@example.com" })).toBeInstanceOf(SmtpMailer);
    expect(createMailer({ mailFrom: "a@example.com" })).toBeInstanceOf(LogMailer);
  });

  it("describes the transport for the start-up log without the key", () => {
    expect(describeMailer(createMailer({ brevoApiKey: KEY, mailFrom: "a@example.com" }))).toBe("Brevo e-mail API");
    expect(describeMailer(createMailer({ smtpUrl: "smtp://u:secret@smtp.example.com:587", mailFrom: "a@example.com" }))).toBe("SMTP");
    expect(describeMailer(createMailer({ mailFrom: "a@example.com" }))).toMatch(/written to this log/);
    for (const m of [createMailer({ brevoApiKey: KEY, mailFrom: "a@example.com" }), createMailer({ smtpUrl: "smtp://u:secret@h:587", mailFrom: "a@example.com" })]) {
      expect(describeMailer(m)).not.toMatch(/xkeysib|secret/);
    }
  });
});

describe("forgot password through the Brevo API (live site set-up)", () => {
  it("sends the reset e-mail with the APP_URL link to Brevo", async () => {
    const { post, calls } = fakeBrevo();
    const app = createTestApp({ mailer: new BrevoMailer(KEY, "Abonelik Takip <team5@example.com>", post), appUrl: "https://subscription-tracking-system.onrender.com" });
    await request(app).post("/auth/register").send({ email: "Furkan@Example.com", password: phrase });

    const reply = await request(app).post("/auth/forgot-password").send({ email: "furkan@example.com" });
    expect(reply.status).toBe(202);
    await vi.waitFor(() => expect(calls).toHaveLength(1));

    const body = json(calls[0]!);
    expect(body.to).toEqual([{ email: "Furkan@Example.com" }]);
    expect(body.subject).toBe("Subscription Tracking System: reset your password");
    expect(String(body.textContent)).toMatch(/^https:\/\/subscription-tracking-system\.onrender\.com\/\?reset=[A-Za-z0-9_-]{43}$/m);
  });

  it("still answers 202 when Brevo refuses, and writes only the reason to the log", async () => {
    const lines: string[] = [];
    const log = vi.spyOn(console, "log").mockImplementation((l: string) => { lines.push(String(l)); });
    const error = vi.spyOn(console, "error").mockImplementation((l: string) => { lines.push(String(l)); });
    const warn = vi.spyOn(console, "warn").mockImplementation((l: string) => { lines.push(String(l)); });
    try {
      const { post, calls } = fakeBrevo(401, { code: "unauthorized", message: "Key not found" });
      const app = createTestApp({ mailer: new BrevoMailer(KEY, "team5@example.com", post) });
      await request(app).post("/auth/register").send({ email: "a@example.com", password: phrase });
      expect((await request(app).post("/auth/forgot-password").send({ email: "a@example.com" })).status).toBe(202);
      await vi.waitFor(() => expect(calls).toHaveLength(1));
      await vi.waitFor(() => expect(lines.join("\n")).toContain("Brevo e-mail API answered 401: Key not found"));
      expect(lines.join("\n")).not.toContain(KEY);
    } finally {
      log.mockRestore(); error.mockRestore(); warn.mockRestore();
    }
  });
});
