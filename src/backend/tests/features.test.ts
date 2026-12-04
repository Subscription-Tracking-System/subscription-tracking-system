import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestApp as createApp } from "./helpers.js";
import { monthsFrom, paymentDaysInMonth } from "../src/domain/schedule.js";

// Fixed clock: Monday 30 November 2026, 12:00 UTC.
const NOW = new Date("2026-11-30T12:00:00Z");
const U1 = { Authorization: "Bearer test-token-user-1" };
const U2 = { Authorization: "Bearer test-token-user-2" };
const TR = { ...U1, "Accept-Language": "tr-TR" };
const base = { currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z" };

let app: ReturnType<typeof createApp>;
beforeEach(() => { app = createApp({ now: () => NOW }); });
const add = (body: Record<string, unknown>, who = U1) => request(app).post("/subscriptions").set(who).send({ ...base, ...body });

describe("categories (feature 1 + 2)", () => {
  it("defaults to OTHER, accepts every category and rejects unknown ones", async () => {
    expect((await add({ name: "A", price: 1 })).body.category).toBe("OTHER");
    expect((await add({ name: "B", price: 1, category: "MUSIC" })).body.category).toBe("MUSIC");
    const bad = await request(app).post("/subscriptions").set(TR).send({ ...base, name: "C", price: 1, category: "FOOD" });
    expect([bad.status, bad.body.code, bad.body.detail]).toEqual([400, "INVALID_INPUT", expect.stringContaining("Kategori")]);
  });

  it("can be changed with PATCH and splits the dashboard total", async () => {
    const a = await add({ name: "Netflix", price: 15.99, currency: "USD", category: "VIDEO" });
    await add({ name: "Cloud", price: 1200, billingCycle: "YEARLY", category: "CLOUD" });
    await add({ name: "Disney", price: 100, category: "VIDEO" });
    let s = (await request(app).get("/dashboard/summary").set(U1)).body;
    expect(s.byCategory).toEqual([{ category: "VIDEO", monthlyTotal: 899.5, count: 2 }, { category: "CLOUD", monthlyTotal: 100, count: 1 }]);
    await request(app).patch(`/subscriptions/${a.body.id}`).set(U1).send({ category: "OTHER" });
    s = (await request(app).get("/dashboard/summary").set(U1)).body;
    expect(s.byCategory.map((c: { category: string }) => c.category)).toEqual(["OTHER", "CLOUD", "VIDEO"]);
  });

  it("leaves paused and cancelled subscriptions out of the split", async () => {
    const a = await add({ name: "A", price: 10, category: "MUSIC" });
    await request(app).patch(`/subscriptions/${a.body.id}`).set(U1).send({ status: "PAUSED" });
    expect((await request(app).get("/dashboard/summary").set(U1)).body.byCategory).toEqual([]);
  });
});

describe("free trial tracking (feature 2)", () => {
  it("stores trialEndsAt, removes it with null and rejects bad values", async () => {
    const a = await add({ name: "Spotify", price: 99.99, trialEndsAt: "2026-12-15T00:00:00Z" });
    expect(a.body.trialEndsAt).toBe("2026-12-15T00:00:00Z");
    const cleared = await request(app).patch(`/subscriptions/${a.body.id}`).set(U1).send({ trialEndsAt: null });
    expect(cleared.status).toBe(200);
    expect("trialEndsAt" in cleared.body).toBe(false);
    expect((await add({ name: "X", price: 1, trialEndsAt: null })).body).not.toHaveProperty("trialEndsAt");
    const bad = await request(app).patch(`/subscriptions/${a.body.id}`).set(U1).send({ trialEndsAt: "next week" });
    expect([bad.status, bad.body.code]).toEqual([400, "INVALID_INPUT"]);
  });
});

describe("payment schedule (features 3 + 5)", () => {
  const sub = (renewalDate: string, billingCycle: "MONTHLY" | "YEARLY" = "MONTHLY", trialEndsAt?: string) => ({ renewalDate, billingCycle, trialEndsAt });

  it("pays on the renewal date and every month after it, never before", () => {
    const s = sub("2026-12-15T09:00:00Z");
    expect(paymentDaysInMonth(s, 2026, 10)).toEqual([]);
    expect(paymentDaysInMonth(s, 2026, 11)).toEqual(["2026-12-15"]);
    expect(paymentDaysInMonth(s, 2027, 5)).toEqual(["2027-06-15"]);
  });

  it("puts yearly payments only in the renewal month", () => {
    const s = sub("2027-01-15T00:00:00Z", "YEARLY");
    expect(paymentDaysInMonth(s, 2027, 0)).toEqual(["2027-01-15"]);
    expect(paymentDaysInMonth(s, 2027, 1)).toEqual([]);
    expect(paymentDaysInMonth(s, 2028, 0)).toEqual(["2028-01-15"]);
  });

  it("moves the 31st to the last day of shorter months (and 29 Feb in leap years)", () => {
    const s = sub("2026-01-31T00:00:00Z");
    expect(paymentDaysInMonth(s, 2026, 1)).toEqual(["2026-02-28"]);
    expect(paymentDaysInMonth(s, 2028, 1)).toEqual(["2028-02-29"]);
    expect(paymentDaysInMonth(s, 2026, 3)).toEqual(["2026-04-30"]);
    expect(paymentDaysInMonth(s, 2026, 4)).toEqual(["2026-05-31"]);
  });

  it("skips payments before the end of a free trial", () => {
    const s = sub("2026-12-01T00:00:00Z", "MONTHLY", "2027-01-10T00:00:00Z");
    expect(paymentDaysInMonth(s, 2026, 11)).toEqual([]);
    expect(paymentDaysInMonth(s, 2027, 0)).toEqual([]);
    expect(paymentDaysInMonth(s, 2027, 1)).toEqual(["2027-02-01"]);
  });

  it("lists months across a year boundary", () => {
    expect(monthsFrom(NOW, 3)).toEqual([[2026, 10], [2026, 11], [2027, 0]]);
  });
});

describe("12-month forecast and calendar (features 3 + 5)", () => {
  beforeEach(async () => {
    await add({ name: "Netflix", price: 15.99, currency: "USD", renewalDate: "2026-11-01T09:00:00Z", category: "VIDEO" });
    await add({ name: "Annual Cloud Plan", price: 1200, billingCycle: "YEARLY", renewalDate: "2027-01-15T09:00:00Z", category: "CLOUD" });
    const p = await add({ name: "Paused", price: 999 });
    await request(app).patch(`/subscriptions/${p.body.id}`).set(U1).send({ status: "PAUSED" });
  });

  it("starts with the current month, puts the yearly price in full in January and totals exactly", async () => {
    const f = (await request(app).get("/dashboard/forecast").set(U1)).body;
    expect(f.months).toHaveLength(12);
    expect(f.months[0]).toEqual({ month: "2026-11", total: 799.5, payments: [expect.objectContaining({ name: "Netflix", date: "2026-11-01", amount: 799.5 })] });
    expect(f.months[2].month).toBe("2027-01");
    expect(f.months[2].total).toBe(1999.5);
    expect(f.months[2].payments.map((p: { name: string }) => p.name)).toEqual(["Netflix", "Annual Cloud Plan"]);
    expect(f.total).toBe(12 * 799.5 + 1200);
  });

  it("converts to the base currency and supports 1 to 24 months", async () => {
    const f = (await request(app).get("/dashboard/forecast?baseCurrency=USD&months=24").set(U1)).body;
    expect(f.baseCurrency).toBe("USD");
    expect(f.months).toHaveLength(24);
    expect(f.months[0].payments[0]).toMatchObject({ price: 15.99, currency: "USD", amount: 15.99 });
    expect(f.total).toBe(24 * 15.99 + 2 * 24);
    for (const q of ["0", "25", "1.5", "abc", "-1"]) {
      const r = await request(app).get(`/dashboard/forecast?months=${q}`).set(U1);
      expect([q, r.status, r.body.code]).toEqual([q, 400, "INVALID_INPUT"]);
    }
  });

  it("is per user and empty for a user without subscriptions", async () => {
    const f = (await request(app).get("/dashboard/forecast?months=2").set(U2)).body;
    expect(f).toEqual({ baseCurrency: "TRY", months: [{ month: "2026-11", total: 0, payments: [] }, { month: "2026-12", total: 0, payments: [] }], total: 0 });
  });
});

// US-10 (SRS v0.6), Product Owner question of 4 Dec 2026: why Netflix 199.99/month showed 2,199.89 and
// Spotify 149.99/month 1,799.88 for "the next 12 months". The window is the 12 calendar months starting
// with the current one, and each subscription is counted from its next payment date (renewalDate).
describe("12-month forecast window (US-10)", () => {
  it("counts a monthly plan 12 times when its next payment is this month and 11 times when it is next month", async () => {
    const dec = new Date("2026-12-04T12:00:00Z");
    const own = createApp({ now: () => dec });
    const post = (body: Record<string, unknown>) => request(own).post("/subscriptions").set(U1).send({ ...base, ...body });
    await post({ name: "Spotify", price: 149.99, renewalDate: "2026-12-20T00:00:00Z" });
    await post({ name: "Netflix", price: 199.99, renewalDate: "2027-01-10T00:00:00Z" });
    const f = (await request(own).get("/dashboard/forecast").set(U1)).body;
    expect(f.months.map((m: { month: string }) => m.month)).toEqual([
      "2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05",
      "2027-06", "2027-07", "2027-08", "2027-09", "2027-10", "2027-11",
    ]);
    const count = (name: string) => f.months.flatMap((m: { payments: { name: string }[] }) => m.payments).filter((p: { name: string }) => p.name === name).length;
    expect([count("Spotify"), count("Netflix")]).toEqual([12, 11]);
    expect(f.months[0].payments.map((p: { name: string }) => p.name)).toEqual(["Spotify"]);
    expect(f.total).toBe(1799.88 + 2199.89);
  });

  it("follows a changed renewal date (changes are reflected in the forecast)", async () => {
    const dec = new Date("2026-12-04T12:00:00Z");
    const own = createApp({ now: () => dec });
    const r = await request(own).post("/subscriptions").set(U1).send({ ...base, name: "Netflix", price: 199.99, renewalDate: "2027-01-10T00:00:00Z" });
    expect((await request(own).get("/dashboard/forecast").set(U1)).body.total).toBe(2199.89);
    await request(own).patch(`/subscriptions/${r.body.id}`).set(U1).send({ renewalDate: "2026-12-10T00:00:00Z" });
    expect((await request(own).get("/dashboard/forecast").set(U1)).body.total).toBe(2399.88);
  });
});

describe("budget limit and alarm (feature 7)", () => {
  it("is 404 until set, then can be read, replaced and removed", async () => {
    const none = await request(app).get("/budget").set(TR);
    expect([none.status, none.body.code, none.body.detail]).toEqual([404, "BUDGET_NOT_FOUND", "Aylık bütçe belirlenmemiş."]);
    expect((await request(app).put("/budget").set(U1).send({ amount: 1500, currency: "TRY" })).body).toEqual({ amount: 1500, currency: "TRY" });
    expect((await request(app).put("/budget").set(U1).send({ amount: 30, currency: "USD" })).body).toEqual({ amount: 30, currency: "USD" });
    expect((await request(app).get("/budget").set(U1)).body).toEqual({ amount: 30, currency: "USD" });
    expect((await request(app).get("/budget").set(U2)).status).toBe(404);
    expect((await request(app).delete("/budget").set(U1)).status).toBe(204);
    expect((await request(app).delete("/budget").set(U1)).status).toBe(404);
  });

  it("rejects zero, negative, missing or extra fields", async () => {
    for (const body of [{ amount: 0, currency: "TRY" }, { amount: -5, currency: "TRY" }, { amount: "10", currency: "TRY" }, { currency: "TRY" }, { amount: 5 }, { amount: 5, currency: "TRY", x: 1 }, [1]]) {
      expect((await request(app).put("/budget").set(U1).send(body)).status).toBe(400);
    }
    expect((await request(app).put("/budget").set(U1).send({ amount: 5, currency: "GBP" })).body.code).toBe("INVALID_CURRENCY");
  });

  it("shows OK, WARNING from 80% and EXCEEDED above the limit, in the base currency", async () => {
    await add({ name: "A", price: 799 });
    const status = async (q = "") => (await request(app).get(`/dashboard/summary${q}`).set(U1)).body.budget;
    expect(await status()).toBeUndefined();
    await request(app).put("/budget").set(U1).send({ amount: 1000, currency: "TRY" });
    expect(await status()).toEqual({ limit: 1000, spent: 799, remaining: 201, usedPercent: 79.9, status: "OK" });
    await add({ name: "B", price: 1 });
    expect((await status()).status).toBe("WARNING");
    await add({ name: "C", price: 300 });
    expect(await status()).toEqual({ limit: 1000, spent: 1100, remaining: -100, usedPercent: 110, status: "EXCEEDED" });
    await request(app).put("/budget").set(U1).send({ amount: 22, currency: "USD" });
    expect(await status("?baseCurrency=USD")).toEqual({ limit: 22, spent: 22, remaining: 0, usedPercent: 100, status: "WARNING" });
  });
});

describe("scenario simulator (feature 6)", () => {
  it("returns totals with and without the given subscriptions and changes nothing", async () => {
    const n = await add({ name: "Netflix", price: 15.99, currency: "USD" });
    await add({ name: "Cloud", price: 1200, billingCycle: "YEARLY" });
    const p = await add({ name: "Paused", price: 50 });
    await request(app).patch(`/subscriptions/${p.body.id}`).set(U1).send({ status: "PAUSED" });
    const r = await request(app).post("/dashboard/simulation").set(U1).send({ excludeIds: [n.body.id, n.body.id, p.body.id] });
    expect(r.body).toEqual({
      baseCurrency: "TRY",
      current: { monthly: 899.5, yearly: 10794, activeSubscriptionsCount: 2 },
      simulated: { monthly: 100, yearly: 1200, activeSubscriptionsCount: 1 },
      monthlySaving: 799.5,
      yearlySaving: 9594,
    });
    expect((await request(app).get("/dashboard/summary").set(U1)).body.totalMonthlyExpense).toBe(899.5);
    const usd = await request(app).post("/dashboard/simulation").set(U1).send({ baseCurrency: "USD", excludeIds: [] });
    expect(usd.body).toMatchObject({ current: { monthly: 17.99 }, monthlySaving: 0, yearlySaving: 0 });
  });

  it("rejects another user's id with 404 and bad bodies with 400", async () => {
    const other = await add({ name: "Theirs", price: 1 }, U2);
    expect((await request(app).post("/dashboard/simulation").set(U1).send({ excludeIds: [other.body.id] })).status).toBe(404);
    for (const body of [{}, { excludeIds: "x" }, { excludeIds: [1] }, { excludeIds: [""] }, { excludeIds: [], baseCurrency: "GBP" }, { excludeIds: [], extra: 1 }]) {
      expect((await request(app).post("/dashboard/simulation").set(U1).send(body)).status).toBe(400);
    }
  });
});

describe("savings assistant (feature 4)", () => {
  const list = async (q = "") => (await request(app).get(`/dashboard/insights${q}`).set(U1)).body as { type: string; amount: number; [k: string]: unknown }[];

  it("is empty without data", async () => {
    expect(await list()).toEqual([]);
  });

  it("warns about a trial that ends within 7 days, not later ones or ended ones", async () => {
    await add({ name: "Soon", price: 50, trialEndsAt: "2026-12-07T00:00:00Z" });
    await add({ name: "Later", price: 50, trialEndsAt: "2026-12-08T00:00:00Z" });
    await add({ name: "Ended", price: 50, trialEndsAt: "2026-11-29T00:00:00Z" });
    const trial = (await list()).filter((i) => i.type === "TRIAL_ENDING");
    expect(trial).toEqual([{ type: "TRIAL_ENDING", subscriptionIds: [expect.any(String)], amount: 600, baseCurrency: "TRY", date: "2026-12-07" }]);
  });

  it("reports a price increase as extra cost per year, not a decrease", async () => {
    const a = await add({ name: "Netflix", price: 15.99, currency: "USD" });
    await add({ name: "Other", price: 5000 });
    await request(app).patch(`/subscriptions/${a.body.id}`).set(U1).send({ price: 17.99 });
    expect((await list()).find((i) => i.type === "PRICE_INCREASE")).toEqual({
      type: "PRICE_INCREASE", subscriptionIds: [a.body.id], amount: 1200, baseCurrency: "TRY", oldPrice: 15.99, newPrice: 17.99, currency: "USD",
    });
    await request(app).patch(`/subscriptions/${a.body.id}`).set(U1).send({ price: 10 });
    expect((await list()).some((i) => i.type === "PRICE_INCREASE")).toBe(false);
    await request(app).patch(`/subscriptions/${a.body.id}`).set(U1).send({ price: 20 });
    await request(app).patch(`/subscriptions/${a.body.id}`).set(U1).send({ currency: "EUR" });
    expect((await list()).some((i) => i.type === "PRICE_INCREASE")).toBe(false); // a currency change resets the history
  });

  it("suggests keeping one of several subscriptions in the same category (not OTHER)", async () => {
    await add({ name: "Spotify", price: 60, category: "MUSIC" });
    await add({ name: "Apple Music", price: 80, category: "MUSIC" });
    await add({ name: "Misc 1", price: 10 });
    await add({ name: "Misc 2", price: 10 });
    const same = (await list()).filter((i) => i.type === "SAME_CATEGORY");
    expect(same).toEqual([{ type: "SAME_CATEGORY", subscriptionIds: [expect.any(String), expect.any(String)], amount: 960, baseCurrency: "TRY", category: "MUSIC" }]);
  });

  it("points out one subscription above 40% of the total, only with two or more", async () => {
    await add({ name: "Big", price: 900 });
    expect((await list()).some((i) => i.type === "HIGH_SHARE")).toBe(false);
    await add({ name: "Small", price: 100 });
    expect((await list()).find((i) => i.type === "HIGH_SHARE")).toMatchObject({ amount: 10800, sharePercent: 90 });
  });

  it("warns when the budget is exceeded and sorts by amount", async () => {
    await add({ name: "A", price: 600 });
    await add({ name: "B", price: 500 });
    await request(app).put("/budget").set(U1).send({ amount: 1000, currency: "TRY" });
    const all = await list();
    expect(all.find((i) => i.type === "BUDGET_EXCEEDED")).toEqual({ type: "BUDGET_EXCEEDED", subscriptionIds: [], amount: 1200, baseCurrency: "TRY" });
    expect(all.map((i) => i.amount)).toEqual([...all.map((i) => i.amount)].sort((a, b) => b - a));
  });

  it("ignores paused subscriptions and converts amounts to the base currency", async () => {
    const a = await add({ name: "Spotify", price: 50, category: "MUSIC" });
    await add({ name: "Tidal", price: 100, category: "MUSIC" });
    expect((await list("?baseCurrency=USD")).find((i) => i.type === "SAME_CATEGORY")).toMatchObject({ amount: 24, baseCurrency: "USD" });
    await request(app).patch(`/subscriptions/${a.body.id}`).set(U1).send({ status: "PAUSED" });
    expect((await list()).some((i) => i.type === "SAME_CATEGORY")).toBe(false);
  });
});
