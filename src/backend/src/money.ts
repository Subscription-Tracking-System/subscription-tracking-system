import Decimal from "decimal.js";
import type { BillingCycle, Currency, DashboardSummary, Subscription } from "./types.js";

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP });

/** Fixture sprint-1-fixed-v2: TRY per one unit. Test data, NOT market rates. */
export const RATE_SET_ID = "sprint-1-fixed-v2";
export const TRY_PER_UNIT: Readonly<Record<Currency, number>> = { TRY: 1, USD: 50, EUR: 56 };

export function monthlyOriginal(price: number, cycle: BillingCycle): Decimal {
  const p = new Decimal(price);
  return cycle === "YEARLY" ? p.div(12) : p;
}

export function toBase(amount: Decimal, from: Currency, base: Currency): Decimal {
  return amount.mul(TRY_PER_UNIT[from]).div(TRY_PER_UNIT[base]);
}

/** Only ACTIVE subscriptions count. Sum unrounded, round the final total once (half-up, 2 dp). */
export function summarize(subs: readonly Subscription[], base: Currency): DashboardSummary {
  let total = new Decimal(0);
  let count = 0;
  for (const s of subs) {
    if (s.status !== "ACTIVE") continue;
    count += 1;
    total = total.plus(toBase(monthlyOriginal(s.price, s.billingCycle), s.currency, base));
  }
  return {
    totalMonthlyExpense: total.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
    baseCurrency: base,
    activeSubscriptionsCount: count,
  };
}
