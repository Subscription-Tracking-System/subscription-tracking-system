import Decimal from "decimal.js";
import { monthlyFactor } from "../domain/subscription.js";
import type { ExchangeRateProvider } from "../rates/exchange-rate-provider.js";
import type { SubscriptionRepository } from "../repository/subscription-repository.js";
import type { Currency, DashboardSummary, Subscription } from "../types.js";

/** Enough digits that sums and products of prices, rates and counts stay exact. */
const Exact = Decimal.clone({ precision: 200, rounding: Decimal.ROUND_HALF_UP });
const exact = (d: Decimal) => new Exact(d.toString());

/**
 * Monthly total of the ACTIVE subscriptions in `base` (FR-07, FR-08, FR-10, BR-03, BR-04, NFR-REL-01,
 * NFR-REL-02):
 *  - MONTHLY counts once, YEARLY is divided by 12;
 *  - every amount is converted with the provider's rate;
 *  - nothing is rounded on the way: each term is kept as an exact fraction, terms are summed per
 *    denominator, there is ONE division at the end, and the result is rounded to 2 decimals half up.
 */
export function summarize(subs: readonly Subscription[], base: Currency, rates: ExchangeRateProvider): DashboardSummary {
  const byDenominator = new Map<string, InstanceType<typeof Exact>>();
  let count = 0;
  for (const s of subs) {
    if (s.status !== "ACTIVE") continue;
    count += 1;
    const m = monthlyFactor(s);
    const r = rates.rate(s.currency, base);
    const numerator = new Exact(s.price).mul(exact(m.numerator)).mul(exact(r.numerator));
    const denominator = exact(m.denominator).mul(exact(r.denominator)).toString();
    byDenominator.set(denominator, (byDenominator.get(denominator) ?? new Exact(0)).plus(numerator));
  }
  // a/b + c/d = (a·d + c·b) / (b·d); there are at most a handful of distinct denominators.
  let num = new Exact(0);
  let den = new Exact(1);
  for (const [d, n] of byDenominator) {
    const dd = new Exact(d);
    num = num.mul(dd).plus(n.mul(den));
    den = den.mul(dd);
  }
  const total = num.div(den).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  return { totalMonthlyExpense: total.toNumber(), baseCurrency: base, activeSubscriptionsCount: count };
}

/** Dashboard Service (architecture.md, class diagram): summary(userId, baseCurrency). */
export class DashboardService {
  constructor(
    private readonly repo: SubscriptionRepository,
    private readonly rates: ExchangeRateProvider,
  ) {}

  summary(userId: string, base: Currency): DashboardSummary {
    return summarize(this.repo.findByUser(userId, "ACTIVE"), base, this.rates);
  }
}
