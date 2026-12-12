import { existsSync } from "node:fs";
import { resolve } from "node:path";
import SwaggerParser from "@apidevtools/swagger-parser";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import request, { type Response } from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { LogMailer } from "../src/mail/mailer.js";
import { createTestApp as createApp } from "./helpers.js";

/**
 * Every response the API gives in a full CRUD + dashboard scenario must be documented in
 * api/openapi.yaml for that operation and status, and its body must match the documented schema
 * (NFR-MNT-01: the contract is the single source of truth).
 */
const candidates = [process.env.OPENAPI_PATH, resolve(__dirname, "../../../api/openapi.yaml")];
const specPath = candidates.find((p): p is string => !!p && existsSync(p));

type Op = { operationId: string; responses: Record<string, { content?: Record<string, { schema: object }> }> };
type Spec = { paths: Record<string, Record<string, Op>> };

describe.skipIf(!specPath)("responses conform to api/openapi.yaml", () => {
  let ops: Record<string, Op>;
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const checked = new Set<string>();

  beforeAll(async () => {
    const spec = (await SwaggerParser.dereference(specPath!)) as unknown as Spec;
    ops = {};
    for (const path of Object.values(spec.paths)) for (const op of Object.values(path)) if (op?.operationId) ops[op.operationId] = op;
  });

  function conforms(operationId: string, res: Response) {
    const op = ops[operationId];
    expect(op, operationId).toBeDefined();
    const documented = op!.responses[String(res.status)];
    expect(documented, `${operationId} returned undocumented status ${res.status}`).toBeDefined();
    checked.add(`${operationId} ${res.status}`);
    const content = documented!.content;
    if (!content) {
      expect(res.text ?? "", `${operationId} ${res.status} must have no body`).toBe("");
      return;
    }
    const type = String(res.headers["content-type"] ?? "").split(";")[0]!;
    const media = content[type];
    expect(media, `${operationId} ${res.status} content-type ${type} not in ${Object.keys(content)}`).toBeDefined();
    const validate = ajv.compile(media!.schema);
    expect(validate(res.body), `${operationId} ${res.status}: ${ajv.errorsText(validate.errors)}`).toBe(true);
  }

  it("covers every operation with success and error responses", async () => {
    const app = createApp({ now: () => new Date("2026-11-30T12:00:00Z"), mailer: new LogMailer(() => undefined) });
    const U1 = { Authorization: "Bearer test-token-user-1", "Accept-Language": "tr-TR" };
    const body = { name: "Netflix", price: 15.99, currency: "USD", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z" };

    conforms("listSubscriptions", await request(app).get("/subscriptions").set(U1));
    conforms("listSubscriptions", await request(app).get("/subscriptions?status=NOPE").set(U1));
    conforms("listSubscriptions", await request(app).get("/subscriptions"));

    const created = await request(app).post("/subscriptions").set(U1).send(body);
    conforms("createSubscription", created);
    expect(created.headers.location).toBe(`/subscriptions/${created.body.id}`);
    conforms("createSubscription", await request(app).post("/subscriptions").set(U1).send({ ...body, name: " NETFLIX " }));
    conforms("createSubscription", await request(app).post("/subscriptions").set(U1).send({ ...body, price: -1 }));
    conforms("createSubscription", await request(app).post("/subscriptions").send(body));
    await request(app).post("/subscriptions").set(U1).send({ ...body, name: "Spotify", price: 1200, currency: "TRY", billingCycle: "YEARLY" });

    const id = created.body.id as string;
    conforms("listSubscriptions", await request(app).get("/subscriptions?status=ACTIVE").set(U1));
    conforms("getSubscription", await request(app).get(`/subscriptions/${id}`).set(U1));
    conforms("getSubscription", await request(app).get("/subscriptions/SUB-0").set(U1));
    conforms("getSubscription", await request(app).get(`/subscriptions/${id}`).set("Accept-Language", "xx"));
    conforms("getSubscription", await request(app).get(`/subscriptions/${id}`));

    conforms("updateSubscription", await request(app).patch(`/subscriptions/${id}`).set(U1).send({ status: "PAUSED" }));
    conforms("updateSubscription", await request(app).patch(`/subscriptions/${id}`).set(U1).send({ name: "spotify" }));
    conforms("updateSubscription", await request(app).patch(`/subscriptions/${id}`).set(U1).send({}));
    conforms("updateSubscription", await request(app).patch("/subscriptions/SUB-0").set(U1).send({ price: 1 }));
    conforms("updateSubscription", await request(app).patch(`/subscriptions/${id}`).send({ price: 1 }));

    for (const base of ["TRY", "USD", "EUR"]) conforms("getDashboardSummary", await request(app).get(`/dashboard/summary?baseCurrency=${base}`).set(U1));
    conforms("getDashboardSummary", await request(app).get("/dashboard/summary").set(U1));
    conforms("getDashboardSummary", await request(app).get("/dashboard/summary?baseCurrency=GBP").set(U1));
    conforms("getDashboardSummary", await request(app).get("/dashboard/summary"));

    // v0.5.0: category, trial, budget, forecast, simulation, insights
    const music = await request(app).post("/subscriptions").set(U1).send({ ...body, name: "Music A", currency: "TRY", price: 60, category: "MUSIC", trialEndsAt: "2026-12-03T00:00:00Z" });
    conforms("createSubscription", music);
    await request(app).post("/subscriptions").set(U1).send({ ...body, name: "Music B", currency: "TRY", price: 80, category: "MUSIC" });
    conforms("updateSubscription", await request(app).patch(`/subscriptions/${music.body.id}`).set(U1).send({ trialEndsAt: null, price: 70 }));
    conforms("updateSubscription", await request(app).patch(`/subscriptions/${music.body.id}`).set(U1).send({ category: "FOOD" }));
    conforms("getBudget", await request(app).get("/budget").set(U1));
    conforms("deleteBudget", await request(app).delete("/budget").set(U1));
    conforms("setBudget", await request(app).put("/budget").set(U1).send({ amount: 0, currency: "TRY" }));
    conforms("setBudget", await request(app).put("/budget").set(U1).send({ amount: 100, currency: "TRY" }));
    conforms("setBudget", await request(app).put("/budget").send({ amount: 100, currency: "TRY" }));
    conforms("getBudget", await request(app).get("/budget").set(U1));
    conforms("getBudget", await request(app).get("/budget").set("Accept-Language", "xx"));
    conforms("getBudget", await request(app).get("/budget"));
    conforms("getDashboardSummary", await request(app).get("/dashboard/summary?baseCurrency=USD").set(U1));
    conforms("getForecast", await request(app).get("/dashboard/forecast?baseCurrency=EUR&months=24").set(U1));
    conforms("getForecast", await request(app).get("/dashboard/forecast").set(U1));
    conforms("getForecast", await request(app).get("/dashboard/forecast?months=25").set(U1));
    conforms("getForecast", await request(app).get("/dashboard/forecast"));
    conforms("simulateDashboard", await request(app).post("/dashboard/simulation").set(U1).send({ excludeIds: [music.body.id] }));
    conforms("simulateDashboard", await request(app).post("/dashboard/simulation").set(U1).send({ excludeIds: "x" }));
    conforms("simulateDashboard", await request(app).post("/dashboard/simulation").set(U1).send({ excludeIds: ["SUB-0"] }));
    conforms("simulateDashboard", await request(app).post("/dashboard/simulation").send({ excludeIds: [] }));
    conforms("listInsights", await request(app).get("/dashboard/insights?baseCurrency=USD").set(U1));
    conforms("listInsights", await request(app).get("/dashboard/insights?baseCurrency=GBP").set(U1));
    conforms("listInsights", await request(app).get("/dashboard/insights"));
    // local accounts (v0.6.0)
    const cred = { email: "furkan@example.com", password: "correct horse 1" };
    const reg = await request(app).post("/auth/register").set("Accept-Language", "tr-TR").send(cred);
    conforms("registerAccount", reg);
    conforms("registerAccount", await request(app).post("/auth/register").send(cred));
    conforms("registerAccount", await request(app).post("/auth/register").send({ email: "x", password: "1" }));
    conforms("login", await request(app).post("/auth/login").send(cred));
    conforms("login", await request(app).post("/auth/login").send({ email: "x" }));
    for (let i = 0; i < 5; i++) conforms("login", await request(app).post("/auth/login").send({ ...cred, password: "wrong password" }));
    conforms("login", await request(app).post("/auth/login").send(cred));
    conforms("getCurrentUser", await request(app).get("/auth/me").set({ Authorization: `Bearer ${reg.body.token}` }));
    conforms("getCurrentUser", await request(app).get("/auth/me").set(U1));
    conforms("getCurrentUser", await request(app).get("/auth/me").set("Accept-Language", "xx"));
    conforms("getCurrentUser", await request(app).get("/auth/me"));

    // e-mail reminders (#69)
    conforms("getNotificationSettings", await request(app).get("/notifications/settings").set(U1));
    conforms("getNotificationSettings", await request(app).get("/notifications/settings").set("Accept-Language", "xx"));
    conforms("getNotificationSettings", await request(app).get("/notifications/settings"));
    conforms("sendTestNotification", await request(app).post("/notifications/test").set(U1));
    conforms("updateNotificationSettings", await request(app).put("/notifications/settings").set(U1).send({ emailEnabled: true, daysBefore: [1] }));
    conforms("updateNotificationSettings", await request(app).put("/notifications/settings").send({ emailEnabled: false, daysBefore: [1] }));
    conforms("updateNotificationSettings", await request(app).put("/notifications/settings").set(U1).send({ email: "a@example.com", emailEnabled: true, daysBefore: [7, 1] }));
    conforms("sendTestNotification", await request(app).post("/notifications/test").set(U1));
    conforms("sendTestNotification", await request(app).post("/notifications/test"));

    // v0.6.1: a mail server that refuses the test e-mail gives the documented 500 problem
    const failing = createApp({ now: () => new Date("2026-11-30T12:00:00Z"), mailer: { transport: "smtp" as const, send: () => Promise.reject(new Error("SMTP down")) } });
    await request(failing).put("/notifications/settings").set(U1).send({ email: "a@example.com", emailEnabled: false, daysBefore: [1] });
    const quiet = console.error;
    console.error = () => undefined;
    try {
      const r = await request(failing).post("/notifications/test").set(U1);
      expect(r.status).toBe(500);
      conforms("sendTestNotification", r);
    } finally {
      console.error = quiet;
    }

    conforms("deleteBudget", await request(app).delete("/budget").set(U1));
    conforms("deleteBudget", await request(app).delete("/budget").set("Accept-Language", "xx"));
    conforms("deleteBudget", await request(app).delete("/budget"));

    conforms("deleteSubscription", await request(app).delete(`/subscriptions/${id}`).set(U1));
    conforms("deleteSubscription", await request(app).delete(`/subscriptions/${id}`).set(U1));
    conforms("deleteSubscription", await request(app).delete(`/subscriptions/${id}`).set("Accept-Language", "tr"));
    conforms("deleteSubscription", await request(app).delete(`/subscriptions/${id}`));

    // forgot password (v0.7.0)
    const mailer = new LogMailer(() => undefined);
    const resetApp = createApp({ now: () => new Date("2026-11-30T12:00:00Z"), mailer });
    await request(resetApp).post("/auth/register").send({ email: "reset@example.com", password: "old password 1" });
    conforms("requestPasswordReset", await request(resetApp).post("/auth/forgot-password").set("Accept-Language", "tr-TR").send({ email: "reset@example.com" }));
    conforms("requestPasswordReset", await request(resetApp).post("/auth/forgot-password").send({ email: "nope" }));
    await new Promise((r) => setTimeout(r, 0));
    const resetToken = /\?reset=([\w-]+)/.exec(mailer.sent[0]!.text)![1]!;
    conforms("resetPassword", await request(resetApp).post("/auth/reset-password").send({ token: resetToken, password: "new password 2" }));
    conforms("resetPassword", await request(resetApp).post("/auth/reset-password").set("Accept-Language", "tr-TR").send({ token: resetToken, password: "new password 3" }));
    conforms("resetPassword", await request(resetApp).post("/auth/reset-password").send({ token: "short", password: "x" }));

    // every documented status of every operation was produced at least once
    const documented = Object.values(ops).flatMap((op) => Object.keys(op.responses).map((s) => `${op.operationId} ${s}`));
    expect(documented.filter((d) => !checked.has(d))).toEqual([]);
  });
});
