import Decimal from "decimal.js";
import type { Subscription } from "../types.js";

/** Billing periods per month as a fraction: MONTHLY 1/1, YEARLY 1/12 (FR-07, BR-03). */
export function monthlyFactor(sub: Pick<Subscription, "billingCycle">): { numerator: Decimal; denominator: Decimal } {
  return { numerator: new Decimal(1), denominator: new Decimal(sub.billingCycle === "YEARLY" ? 12 : 1) };
}

/**
 * Subscription.monthlyPrice() from the class diagram: the monthly equivalent in the subscription's
 * own currency, unrounded. Use it for display; the dashboard total uses the exact fraction form.
 */
export function monthlyPrice(sub: Pick<Subscription, "price" | "billingCycle">): Decimal {
  const f = monthlyFactor(sub);
  return new Decimal(sub.price).mul(f.numerator).div(f.denominator);
}
