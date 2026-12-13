import { describe, expect, it } from "vitest";
import fixture from "./fixtures/monthly-summary.json";
import { monthlyPrice } from "../src/domain/subscription.js";
import { FixedRateProvider, SPRINT_1_FIXED_V2, type ExchangeRateProvider } from "../src/rates/exchange-rate-provider.js";
import { InMemorySubscriptionRepository } from "../src/repository/subscription-repository.js";
import { DashboardService, summarize } from "../src/services/dashboard-service.js";
import type { BillingCycle, Currency, Subscription, SubscriptionStatus } from "../src/types.js";

const rates = new FixedRateProvider();
// The Sprint 1 fixture predates categories; the API stores OTHER when a client sends none.
const subs = fixture.subscriptions.map((s) => ({ ...s, category: "OTHER" })) as Subscription[];
let n = 0;
const sub = (price: number, currency: Currency = "TRY", billingCycle: BillingCycle = "MONTHLY", status: SubscriptionStatus = "ACTIVE"): Subscription =>
  ({ id: `S${++n}`, name: `S${n}`, price, currency, billingCycle, renewalDate: "2026-12-01T00:00:00Z", status, category: "OTHER" });

describe("monthly equivalent (fixture sprint-1-fixed-v2)", () => {
  for (const expected of fixture.expectedSummaries) {
    it(`matches the documented ${expected.baseCurrency} summary`, () => {
      expect(summarize(subs, expected.baseCurrency as Currency, rates)).toMatchObject(expected);
    });
  }

  it("uses the documented rate set", () => {
    expect(rates.id).toBe(fixture.rateSetId);
    expect(Object.fromEntries(Object.entries(SPRINT_1_FIXED_V2).map(([k, v]) => [k, String(v)]))).toEqual(fixture.tryPerUnit);
  });

  it("returns zero total and count when nothing is ACTIVE (PAUSED and CANCELLED never count)", () => {
    expect(summarize([], "USD", rates)).toEqual({ totalMonthlyExpense: 0, baseCurrency: "USD", activeSubscriptionsCount: 0, totalYearlyExpense: 0, byCategory: [] });
    expect(summarize([sub(10, "EUR", "MONTHLY", "PAUSED"), sub(10, "USD", "YEARLY", "CANCELLED")], "TRY", rates))
      .toEqual({ totalMonthlyExpense: 0, baseCurrency: "TRY", activeSubscriptionsCount: 0, totalYearlyExpense: 0, byCategory: [] });
  });

  it("counts a free ACTIVE subscription but adds nothing", () => {
    expect(summarize([sub(0)], "TRY", rates)).toMatchObject({ totalMonthlyExpense: 0, baseCurrency: "TRY", activeSubscriptionsCount: 1 });
  });

  it("divides yearly prices by 12 regardless of renewal month", () => {
    expect(summarize([sub(1200, "TRY", "YEARLY")], "TRY", rates).totalMonthlyExpense).toBe(100);
    expect(summarize([sub(100, "TRY", "YEARLY")], "TRY", rates).totalMonthlyExpense).toBe(8.33); // 8.333… (NFR-REL-02)
  });

  it("converts every pair of currencies with the fixed rates", () => {
    expect(summarize([sub(1, "USD")], "TRY", rates).totalMonthlyExpense).toBe(50);
    expect(summarize([sub(1, "EUR")], "TRY", rates).totalMonthlyExpense).toBe(56);
    expect(summarize([sub(50, "TRY")], "USD", rates).totalMonthlyExpense).toBe(1);
    expect(summarize([sub(56, "TRY")], "EUR", rates).totalMonthlyExpense).toBe(1);
    expect(summarize([sub(56, "USD")], "EUR", rates).totalMonthlyExpense).toBe(50);
    expect(summarize([sub(1, "EUR")], "USD", rates).totalMonthlyExpense).toBe(1.12);
  });
});

describe("rounding: no intermediate rounding, final total half up to 2 decimals (NFR-REL-01)", () => {
  it("rounds an exact half cent up", () => {
    expect(summarize([sub(0.005)], "TRY", rates).totalMonthlyExpense).toBe(0.01);
    expect(summarize([sub(0.004), sub(0.004)], "TRY", rates).totalMonthlyExpense).toBe(0.01); // 0.008
    expect(summarize([sub(0.28)], "EUR", rates).totalMonthlyExpense).toBe(0.01); // 0.28 / 56 = 0.005
    expect(summarize([sub(0.06, "TRY", "YEARLY")], "TRY", rates).totalMonthlyExpense).toBe(0.01); // 0.06 / 12 = 0.005
  });

  it("gives the yearly total from the exact monthly total, not from the rounded one", () => {
    // 100 TRY/year + 0.004 TRY/month: monthly 8.337 -> 8.34, but yearly is 100.048 -> 100.05 (not 8.34 x 12 = 100.08)
    expect(summarize([sub(100, "TRY", "YEARLY"), sub(0.004)], "TRY", rates)).toMatchObject({ totalMonthlyExpense: 8.34, totalYearlyExpense: 100.05 });
  });

  it("does not round each subscription first", () => {
    // three times 0.004 = 0.012 -> 0.01; rounding each first would give 0.00
    expect(summarize([sub(0.004), sub(0.004), sub(0.004)], "TRY", rates).totalMonthlyExpense).toBe(0.01);
  });

  it("stays exact when parts are non-terminating but the sum hits .xx5 (regression found in Sprint 3)", () => {
    // 0.04/12 + 0.13*50/12 = 6.54/12 = 0.545 exactly -> 0.55. Converting each part with 40 digits gave 0.54.
    expect(summarize([sub(0.04, "TRY", "YEARLY"), sub(0.13, "USD", "YEARLY")], "TRY", rates).totalMonthlyExpense).toBe(0.55);
    expect(summarize([sub(0.04, "TRY", "YEARLY"), sub(1.63, "USD", "YEARLY")], "TRY", rates).totalMonthlyExpense).toBe(6.8);
  });

  it("matches exact rational arithmetic on 3000 random portfolios", () => {
    // Independent oracle with BigInt fractions: total = Σ price·rate[from]·(12 or 1) / (12·rate[base]).
    let seed = 20261130;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    const cur: Currency[] = ["TRY", "USD", "EUR"];
    for (let i = 0; i < 3000; i++) {
      const base = cur[Math.floor(rnd() * 3)]!;
      const items = Array.from({ length: 1 + Math.floor(rnd() * 6) }, () =>
        sub(Math.floor(rnd() * 500000) / 1000, cur[Math.floor(rnd() * 3)]!, rnd() < 0.5 ? "YEARLY" : "MONTHLY", rnd() < 0.8 ? "ACTIVE" : "PAUSED"));
      let N = 0n;
      const D = 12n * BigInt(SPRINT_1_FIXED_V2[base]) * 1000n;
      for (const s of items) {
        if (s.status !== "ACTIVE") continue;
        N += BigInt(Math.round(s.price * 1000)) * BigInt(SPRINT_1_FIXED_V2[s.currency]) * (s.billingCycle === "YEARLY" ? 1n : 12n);
      }
      const cents = (2n * N * 100n + D) / (2n * D); // half up for N >= 0
      expect(summarize(items, base, rates).totalMonthlyExpense, JSON.stringify({ base, items })).toBe(Number(cents) / 100);
    }
  });

  it("keeps large totals exact", () => {
    const many = Array.from({ length: 1000 }, () => sub(999999.99, "EUR", "MONTHLY"));
    expect(summarize(many, "TRY", rates).totalMonthlyExpense).toBe(55999999440);
  });
});

describe("Exchange Rate Provider (NFR-MNT-05)", () => {
  it("returns exact fractions, 1/1 for the same currency", () => {
    const r = rates.rate("USD", "EUR");
    expect([r.numerator.toString(), r.denominator.toString()]).toEqual(["50", "56"]);
    const same = rates.rate("EUR", "EUR");
    expect([same.numerator.toString(), same.denominator.toString()]).toEqual(["1", "1"]);
  });

  it("rejects missing, zero or negative rates", () => {
    expect(() => new FixedRateProvider({ TRY: 1, USD: 0, EUR: 56 })).toThrow(/USD/);
    expect(() => new FixedRateProvider({ TRY: 1, USD: 50, EUR: -1 })).toThrow(/EUR/);
    expect(() => new FixedRateProvider({ TRY: 1, USD: Number.NaN, EUR: 56 })).toThrow(/USD/);
  });

  it("can be replaced: the service only depends on the interface", () => {
    const live: ExchangeRateProvider = { id: "other", rate: (from, to) => new FixedRateProvider({ TRY: 1, USD: 40, EUR: 45 }).rate(from, to) };
    const repo = new InMemorySubscriptionRepository();
    repo.save("u", sub(1, "USD"));
    expect(new DashboardService(repo, live).summary("u", "TRY").totalMonthlyExpense).toBe(40);
  });
});

describe("Subscription.monthlyPrice()", () => {
  it("is the price for MONTHLY and price / 12 for YEARLY, unrounded", () => {
    expect(monthlyPrice({ price: 15.99, billingCycle: "MONTHLY" }).toString()).toBe("15.99");
    expect(monthlyPrice({ price: 1200, billingCycle: "YEARLY" }).toString()).toBe("100");
    expect(monthlyPrice({ price: 100, billingCycle: "YEARLY" }).toFixed(4)).toBe("8.3333");
  });
});

describe("Dashboard Service", () => {
  it("summarizes only the given user's subscriptions", () => {
    const repo = new InMemorySubscriptionRepository();
    repo.save("u1", sub(100));
    repo.save("u2", sub(999));
    expect(new DashboardService(repo, rates).summary("u1", "TRY")).toMatchObject({ totalMonthlyExpense: 100, baseCurrency: "TRY", activeSubscriptionsCount: 1 });
  });
});
