import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestApp as createApp } from "./helpers.js";

const U1 = { Authorization: "Bearer test-token-user-1" };
const U2 = { Authorization: "Bearer test-token-user-2" };
const netflix = { name: "Netflix", price: 15.99, currency: "USD", billingCycle: "MONTHLY", renewalDate: "2026-11-01T09:00:00Z" };
const cloud = { name: "Annual Cloud Plan", price: 1200, currency: "TRY", billingCycle: "YEARLY", renewalDate: "2027-01-15T09:00:00Z" };

let app: ReturnType<typeof createApp>;
beforeEach(() => { app = createApp(); });

describe("authentication stub", () => {
  it("401 problem+json with Bearer challenge when token missing", async () => {
    const res = await request(app).get("/subscriptions");
    expect(res.status).toBe(401);
    expect(res.headers["content-type"]).toMatch(/application\/problem\+json/);
    expect(res.headers["www-authenticate"]).toBe("Bearer");
    expect(res.body).toMatchObject({ status: 401, code: "UNAUTHORIZED", title: "Unauthorized" });
  });
  it("401 for unknown token", async () => {
    const res = await request(app).get("/subscriptions").set("Authorization", "Bearer nope");
    expect(res.status).toBe(401);
  });
});

describe("US-02 create subscription", () => {
  it("201 with Location, ACTIVE status and original currency", async () => {
    const res = await request(app).post("/subscriptions").set(U1).send(netflix);
    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/subscriptions/${res.body.id}`);
    expect(res.body).toMatchObject({ ...netflix, status: "ACTIVE" });
  });
  it.each([
    ["negative price", { ...netflix, price: -1 }, "INVALID_INPUT"],
    ["string price", { ...netflix, price: "15.99" }, "INVALID_INPUT"],
    ["blank name", { ...netflix, name: "   " }, "INVALID_INPUT"],
    ["missing field", { name: "X", price: 1, currency: "USD", billingCycle: "MONTHLY" }, "INVALID_INPUT"],
    ["unknown field", { ...netflix, userId: "user-2" }, "INVALID_INPUT"],
    ["bad cycle", { ...netflix, billingCycle: "WEEKLY" }, "INVALID_INPUT"],
    ["date without offset", { ...netflix, renewalDate: "2026-11-01T09:00:00" }, "INVALID_INPUT"],
    ["unsupported currency", { ...netflix, currency: "GBP" }, "INVALID_CURRENCY"],
  ])("400 for %s", async (_n, body, code) => {
    const res = await request(app).post("/subscriptions").set(U1).send(body);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe(code);
    expect(res.body.status).toBe(400);
  });
  it("400 for malformed JSON", async () => {
    const res = await request(app).post("/subscriptions").set(U1).set("Content-Type", "application/json").send("{bad");
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_INPUT");
  });
  it("malformed JSON: localized 400 with a token, 401 without one (locale, token, then body)", async () => {
    const tr = await request(app).post("/subscriptions").set(U1).set("Accept-Language", "tr-TR")
      .set("Content-Type", "application/json").send("{bad");
    expect(tr.status).toBe(400);
    expect(tr.headers["content-language"]).toBe("tr-TR");
    const anon = await request(app).post("/subscriptions").set("Content-Type", "application/json").send("{bad");
    expect(anon.status).toBe(401);
    expect(anon.body.code).toBe("UNAUTHORIZED");
  });
  it("Q4: Turkish dotted and dotless I do not collide (current rule, pending SRS)", async () => {
    expect((await request(app).post("/subscriptions").set(U1).send({ ...netflix, name: "İstanbul Kart" })).status).toBe(201);
    expect((await request(app).post("/subscriptions").set(U1).send({ ...netflix, name: "istanbul kart" })).status).toBe(201);
    expect((await request(app).post("/subscriptions").set(U1).send({ ...netflix, name: "Iğdır Gazete" })).status).toBe(201);
    expect((await request(app).post("/subscriptions").set(U1).send({ ...netflix, name: "ığdır gazete" })).status).toBe(201);
    const same = await request(app).post("/subscriptions").set(U1).send({ ...netflix, name: " İSTANBUL KART " });
    expect(same.status).toBe(409);
  });
  it("409 for duplicate name (trim + case-insensitive); other users may reuse it", async () => {
    await request(app).post("/subscriptions").set(U1).send(netflix);
    const dup = await request(app).post("/subscriptions").set(U1).send({ ...netflix, name: "  netflix " });
    expect(dup.status).toBe(409);
    expect(dup.body.code).toBe("DUPLICATE_SUBSCRIPTION");
    const other = await request(app).post("/subscriptions").set(U2).send(netflix);
    expect(other.status).toBe(201);
  });
});

describe("US-01 localized errors", () => {
  it("returns Turkish title/detail with the same code", async () => {
    const res = await request(app).post("/subscriptions").set(U1).set("Accept-Language", "tr-TR").send({ ...netflix, price: -1 });
    expect(res.status).toBe(400);
    expect(res.headers["content-language"]).toBe("tr-TR");
    expect(res.body).toMatchObject({ code: "INVALID_INPUT", title: "Geçersiz İstek", detail: "Fiyat sıfır veya pozitif bir sayı olmalıdır." });
  });
  it("defaults to en-US", async () => {
    const res = await request(app).post("/subscriptions").set(U1).send({ ...netflix, price: -1 });
    expect(res.headers["content-language"]).toBe("en-US");
    expect(res.body.title).toBe("Bad Request");
  });
  it("400 with English message for an unsupported locale", async () => {
    const res = await request(app).get("/subscriptions").set(U1).set("Accept-Language", "de-DE");
    expect(res.status).toBe(400);
    expect(res.headers["content-language"]).toBe("en-US");
  });
});

describe("US-05 read, update, delete", () => {
  it("lists only the caller's subscriptions and filters by status", async () => {
    const a = await request(app).post("/subscriptions").set(U1).send(netflix);
    await request(app).post("/subscriptions").set(U1).send(cloud);
    await request(app).post("/subscriptions").set(U2).send({ ...netflix, name: "Other" });
    await request(app).patch(`/subscriptions/${a.body.id}`).set(U1).send({ status: "PAUSED" });
    expect((await request(app).get("/subscriptions").set(U1)).body).toHaveLength(2);
    expect((await request(app).get("/subscriptions?status=PAUSED").set(U1)).body).toHaveLength(1);
    expect((await request(app).get("/subscriptions?status=BOGUS").set(U1)).status).toBe(400);
    expect((await request(app).get("/subscriptions").set(U2)).body).toHaveLength(1);
  });
  it("returns an empty array when the user has none", async () => {
    expect((await request(app).get("/subscriptions").set(U1)).body).toEqual([]);
  });
  it("PATCH is partial, supports status and rejects empty/null/unknown bodies", async () => {
    const { body } = await request(app).post("/subscriptions").set(U1).send(netflix);
    const ok = await request(app).patch(`/subscriptions/${body.id}`).set(U1).send({ price: 17.99 });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ ...netflix, price: 17.99, status: "ACTIVE" });
    expect((await request(app).patch(`/subscriptions/${body.id}`).set(U1).send({})).status).toBe(400);
    expect((await request(app).patch(`/subscriptions/${body.id}`).set(U1).send({ price: null })).status).toBe(400);
    expect((await request(app).patch(`/subscriptions/${body.id}`).set(U1).send({ id: "x" })).status).toBe(400);
    const cancelled = await request(app).patch(`/subscriptions/${body.id}`).set(U1).send({ status: "CANCELLED" });
    expect(cancelled.body.status).toBe("CANCELLED");
    expect((await request(app).get(`/subscriptions/${body.id}`).set(U1)).status).toBe(200); // record kept
  });
  it("Q5: any status can change to any other status in release 1", async () => {
    const { body } = await request(app).post("/subscriptions").set(U1).send(netflix);
    for (const status of ["PAUSED", "CANCELLED", "ACTIVE", "CANCELLED", "PAUSED", "ACTIVE"]) {
      const res = await request(app).patch(`/subscriptions/${body.id}`).set(U1).send({ status });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe(status);
    }
  });
  it("PATCH rename conflicts return 409 but renaming to itself is fine", async () => {
    const a = await request(app).post("/subscriptions").set(U1).send(netflix);
    await request(app).post("/subscriptions").set(U1).send(cloud);
    expect((await request(app).patch(`/subscriptions/${a.body.id}`).set(U1).send({ name: "annual cloud plan" })).status).toBe(409);
    expect((await request(app).patch(`/subscriptions/${a.body.id}`).set(U1).send({ name: "NETFLIX" })).status).toBe(200);
  });
  it("another user's or unknown id returns the same 404", async () => {
    const { body } = await request(app).post("/subscriptions").set(U1).send(netflix);
    const foreign = await request(app).get(`/subscriptions/${body.id}`).set(U2);
    const missing = await request(app).get("/subscriptions/SUB-0").set(U2);
    expect(foreign.status).toBe(404);
    expect(foreign.body).toEqual(missing.body);
    expect(foreign.body.code).toBe("SUBSCRIPTION_NOT_FOUND");
    expect((await request(app).patch(`/subscriptions/${body.id}`).set(U2).send({ status: "PAUSED" })).status).toBe(404);
    expect((await request(app).delete(`/subscriptions/${body.id}`).set(U2)).status).toBe(404);
  });
  it("DELETE removes permanently with 204 and no body", async () => {
    const { body } = await request(app).post("/subscriptions").set(U1).send(netflix);
    const del = await request(app).delete(`/subscriptions/${body.id}`).set(U1);
    expect(del.status).toBe(204);
    expect(del.text).toBe("");
    expect((await request(app).get(`/subscriptions/${body.id}`).set(U1)).status).toBe(404);
  });
});

describe("US-03 / US-06 dashboard summary", () => {
  it("matches the documented fixture example in TRY, USD and EUR and tracks changes", async () => {
    const a = await request(app).post("/subscriptions").set(U1).send(netflix);
    await request(app).post("/subscriptions").set(U1).send(cloud);
    await request(app).post("/subscriptions").set(U1).send({ name: "Paused Service", price: 999, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-11-05T09:00:00Z" })
      .then((r) => request(app).patch(`/subscriptions/${r.body.id}`).set(U1).send({ status: "PAUSED" }));
    const get = (q = "") => request(app).get(`/dashboard/summary${q}`).set(U1).then((r) => r.body);
    expect(await get()).toEqual({ totalMonthlyExpense: 899.5, baseCurrency: "TRY", activeSubscriptionsCount: 2, totalYearlyExpense: 10794, byCategory: [{ category: "OTHER", monthlyTotal: 899.5, count: 2 }] });
    expect(await get("?baseCurrency=USD")).toMatchObject({ totalMonthlyExpense: 17.99, baseCurrency: "USD", activeSubscriptionsCount: 2 });
    expect(await get("?baseCurrency=EUR")).toMatchObject({ totalMonthlyExpense: 16.06, baseCurrency: "EUR", activeSubscriptionsCount: 2 });
    await request(app).delete(`/subscriptions/${a.body.id}`).set(U1);
    expect(await get()).toMatchObject({ totalMonthlyExpense: 100, baseCurrency: "TRY", activeSubscriptionsCount: 1 });
  });
  it("is zero for a user without subscriptions and 400 for an unsupported base currency", async () => {
    expect((await request(app).get("/dashboard/summary").set(U2)).body).toEqual({ totalMonthlyExpense: 0, baseCurrency: "TRY", activeSubscriptionsCount: 0, totalYearlyExpense: 0, byCategory: [] });
    const bad = await request(app).get("/dashboard/summary?baseCurrency=GBP").set(U1);
    expect(bad.status).toBe(400);
    expect(bad.body.code).toBe("INVALID_CURRENCY");
  });
});
