import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createTestApp as createApp } from "./helpers.js";
import { loadConfig } from "../src/config.js";
import { InMemorySubscriptionRepository } from "../src/repository/subscription-repository.js";

const U1 = { Authorization: "Bearer test-token-user-1" };

describe("health check (Docker / hosting)", () => {
  it("answers without token or locale", async () => {
    const res = await request(createApp()).get("/health").set("Accept-Language", "de-DE");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
    expect(res.headers["cache-control"]).toBe("no-store");
  });
});

describe("security headers", () => {
  it("are set on API responses, and x-powered-by is not", async () => {
    const res = await request(createApp()).get("/subscriptions").set(U1);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBe("DENY");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});

describe("CORS for a split deployment", () => {
  const app = createApp({ corsOrigins: ["https://ui.example.com"] });

  it("answers a preflight from an allowed origin before locale and auth", async () => {
    const res = await request(app).options("/subscriptions")
      .set("Origin", "https://ui.example.com").set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "authorization,content-type,accept-language");
    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe("https://ui.example.com");
    expect(res.headers["access-control-allow-headers"]).toContain("Accept-Language");
    expect(res.headers["access-control-allow-methods"]).toContain("PATCH");
  });

  it("adds CORS headers to normal and error responses for allowed origins only", async () => {
    const ok = await request(app).get("/subscriptions").set(U1).set("Origin", "https://ui.example.com");
    expect(ok.headers["access-control-allow-origin"]).toBe("https://ui.example.com");
    expect(ok.headers["access-control-expose-headers"]).toContain("Location");
    const denied = await request(app).get("/subscriptions").set("Origin", "https://ui.example.com");
    expect(denied.status).toBe(401);
    expect(denied.headers["access-control-allow-origin"]).toBe("https://ui.example.com");
    const other = await request(app).get("/subscriptions").set(U1).set("Origin", "https://evil.example.com");
    expect(other.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("is off by default", async () => {
    const res = await request(createApp()).get("/subscriptions").set(U1).set("Origin", "https://ui.example.com");
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

describe("serving the built UI from the API (one container, one URL)", () => {
  const dir = mkdtempSync(join(tmpdir(), "ui-"));
  writeFileSync(join(dir, "index.html"), "<!doctype html><title>UI</title>");
  writeFileSync(join(dir, "app.js"), "console.log(1)");
  writeFileSync(join(dir, "sw.js"), "self.addEventListener('install', () => {})");
  const app = createApp({ staticDir: dir });

  it("serves index.html at / and assets without a token", async () => {
    const index = await request(app).get("/");
    expect(index.status).toBe(200);
    expect(index.text).toContain("<title>UI</title>");
    expect(index.headers["cache-control"]).toBe("no-cache");
    const asset = await request(app).get("/app.js");
    expect([asset.status, asset.headers["cache-control"]]).toEqual([200, "public, max-age=3600"]);
  });

  it("serves the notification service worker as JavaScript that is always revalidated", async () => {
    const sw = await request(app).get("/sw.js");
    expect(sw.status).toBe(200);
    expect(sw.headers["content-type"]).toMatch(/javascript/);
    expect(sw.headers["cache-control"]).toBe("no-cache");
  });

  it("keeps the API behind the token", async () => {
    expect((await request(app).get("/subscriptions")).status).toBe(401);
    expect((await request(app).get("/subscriptions").set(U1)).status).toBe(200);
  });

  it("refuses a folder without index.html", () => {
    expect(() => createApp({ staticDir: mkdtempSync(join(tmpdir(), "empty-")) })).toThrow(/index.html/);
  });
});

describe("unexpected errors", () => {
  it("become a localized 500 problem without internals (NFR-SEC-03, NFR-REL-04)", async () => {
    const repo = new InMemorySubscriptionRepository();
    repo.findByUser = () => { throw new Error("secret at /srv/app/db.ts:42"); };
    const errors: unknown[] = [];
    const spy = console.error;
    console.error = (e: unknown) => errors.push(e);
    try {
      const res = await request(createApp({ repo })).get("/subscriptions").set(U1).set("Accept-Language", "tr-TR");
      expect(res.status).toBe(500);
      expect(res.headers["content-type"]).toContain("application/problem+json");
      expect(res.body).toEqual({ type: "about:blank", title: "Sunucu Hatası", status: 500, code: "INTERNAL_ERROR", detail: expect.any(String) });
      expect(JSON.stringify(res.body)).not.toMatch(/secret|\/srv|db\.ts|Error:/);
      expect(errors).toHaveLength(1); // logged on the server only
    } finally {
      console.error = spy;
    }
  });

  it("an oversized body is a 400, not a 500", async () => {
    const res = await request(createApp()).post("/subscriptions").set(U1).set("Content-Type", "application/json").send(`{"name":"${"x".repeat(200_000)}"}`);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_INPUT");
  });
});

describe("configuration from the environment", () => {
  it("has defaults for local development", () => {
    expect(loadConfig({})).toEqual({ port: 8000, host: "0.0.0.0", corsOrigins: [], staticDir: undefined, dbPath: undefined, smtpUrl: undefined, mailFrom: expect.stringContaining("no-reply@"), brevoApiKey: undefined, reminderIntervalMinutes: 60, jwtSecret: undefined, testTokens: true, appUrl: "http://localhost:8000" });
  });

  it("reads PORT, HOST, CORS_ORIGINS and STATIC_DIR", () => {
    expect(loadConfig({ PORT: "10000", HOST: "127.0.0.1", CORS_ORIGINS: " https://a.example.com/, https://b.example.com ,", STATIC_DIR: "/app/public" }))
      .toEqual({ port: 10000, host: "127.0.0.1", corsOrigins: ["https://a.example.com", "https://b.example.com"], staticDir: "/app/public", dbPath: undefined, smtpUrl: undefined, mailFrom: expect.any(String), brevoApiKey: undefined, reminderIntervalMinutes: 60, jwtSecret: undefined, testTokens: true, appUrl: "http://localhost:10000" });
  });

  it("reads the mail settings and the reminder interval", () => {
    expect(loadConfig({ SMTP_URL: "smtp://mailpit:1025", MAIL_FROM: "Team 5 <t5@example.com>", REMINDER_INTERVAL_MINUTES: "0" }))
      .toMatchObject({ smtpUrl: "smtp://mailpit:1025", mailFrom: "Team 5 <t5@example.com>", reminderIntervalMinutes: 0 });
    expect(loadConfig({ BREVO_API_KEY: " xkeysib-abc " }).brevoApiKey).toBe("xkeysib-abc");
    expect(loadConfig({ BREVO_API_KEY: "  " }).brevoApiKey).toBeUndefined();
    for (const REMINDER_INTERVAL_MINUTES of ["-1", "1.5", "abc", "2000"]) expect(() => loadConfig({ REMINDER_INTERVAL_MINUTES })).toThrow(/REMINDER_INTERVAL_MINUTES/);
  });

  it("reads the sign-in settings: test tokens off in production unless switched on, JWT_SECRET of 32+ characters", () => {
    const secret = "x".repeat(32);
    expect(loadConfig({ JWT_SECRET: ` ${secret} ` })).toMatchObject({ jwtSecret: secret, testTokens: true });
    expect(loadConfig({ APP_URL: " https://subs.example.com/ " }).appUrl).toBe("https://subs.example.com");
    expect(loadConfig({ NODE_ENV: "production" }).testTokens).toBe(false);
    expect(loadConfig({ NODE_ENV: "production", AUTH_TEST_TOKENS: "ON" }).testTokens).toBe(true);
    expect(loadConfig({ AUTH_TEST_TOKENS: "off" }).testTokens).toBe(false);
    expect(() => loadConfig({ AUTH_TEST_TOKENS: "yes" })).toThrow(/AUTH_TEST_TOKENS/);
    expect(() => loadConfig({ JWT_SECRET: "short" })).toThrow(/JWT_SECRET/);
  });

  it("rejects an invalid PORT", () => {
    for (const PORT of ["abc", "0", "70000", "80.5"]) expect(() => loadConfig({ PORT })).toThrow(/PORT/);
  });
});
