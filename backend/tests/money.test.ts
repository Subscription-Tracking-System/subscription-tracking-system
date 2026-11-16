import { describe, expect, it } from "vitest";
import fixture from "./fixtures/monthly-summary.json";
import { summarize } from "../src/money.js";
import type { Subscription } from "../src/types.js";

const subs = fixture.subscriptions as Subscription[];

describe("monthly equivalent (fixture sprint-1-fixed-v2)", () => {
  for (const expected of fixture.expectedSummaries) {
    it(`matches the documented ${expected.baseCurrency} summary`, () => {
      expect(summarize(subs, expected.baseCurrency as "TRY" | "USD" | "EUR")).toEqual(expected);
    });
  }

  it("returns zero total and count when nothing is ACTIVE", () => {
    expect(summarize([], "USD")).toEqual({ totalMonthlyExpense: 0, baseCurrency: "USD", activeSubscriptionsCount: 0 });
  });

  it("counts a free ACTIVE subscription but adds nothing", () => {
    const free: Subscription = { id: "x", name: "Free", price: 0, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z", status: "ACTIVE" };
    expect(summarize([free], "TRY")).toEqual({ totalMonthlyExpense: 0, baseCurrency: "TRY", activeSubscriptionsCount: 1 });
  });

  it("rounds the final sum once, half-up (no intermediate rounding)", () => {
    // 0.005 TRY/month -> 0.01 (half-up); three 1/3 USD-equivalents must not be rounded individually
    const mk = (price: number): Subscription => ({ id: String(price), name: String(price), price, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z", status: "ACTIVE" });
    expect(summarize([mk(0.005)], "TRY").totalMonthlyExpense).toBe(0.01);
    expect(summarize([mk(0.004), mk(0.004)], "TRY").totalMonthlyExpense).toBe(0.01); // 0.008 -> 0.01
  });

  it("divides yearly prices by 12 regardless of renewal month", () => {
    const y: Subscription = { id: "y", name: "Y", price: 1200, currency: "TRY", billingCycle: "YEARLY", renewalDate: "2027-07-01T00:00:00Z", status: "ACTIVE" };
    expect(summarize([y], "TRY").totalMonthlyExpense).toBe(100);
  });
});
