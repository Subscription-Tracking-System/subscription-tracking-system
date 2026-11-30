import { convertFraction, Exact, round2 } from "../domain/money.js";
import type { ExchangeRateProvider } from "../rates/exchange-rate-provider.js";
import type { BudgetRepository } from "../repository/budget-repository.js";
import type { SubscriptionRepository } from "../repository/subscription-repository.js";
import type { Category, Currency, Insight, PriceChange, Subscription } from "../types.js";
import { budgetStatus, monthlyFraction, monthlyTotal } from "./dashboard-service.js";

/** A trial that ends within this many days is reported. */
export const TRIAL_WARNING_DAYS = 7;
/** One subscription above this share of the monthly total is reported (with at least two active). */
export const HIGH_SHARE_PERCENT = 40;
const DAY = 86_400_000;

const yearly = (s: Subscription, base: Currency, rates: ExchangeRateProvider) => {
  const f = monthlyFraction(s, base, rates);
  return f.numerator.mul(12).div(f.denominator);
};

/**
 * Savings assistant (feature 4): rule-based suggestions from the user's own data. Every `amount` is a
 * yearly amount in the base currency:
 *  - TRIAL_ENDING: a free trial ends within 7 days; amount = what the subscription costs per year after it.
 *  - BUDGET_EXCEEDED: the monthly total is above the budget; amount = yearly overspend.
 *  - PRICE_INCREASE: the last price change was an increase; amount = extra cost per year.
 *  - SAME_CATEGORY: two or more active subscriptions in one category (not OTHER); amount = what
 *    keeping only the cheapest one would save per year.
 *  - HIGH_SHARE: one subscription is more than 40% of the monthly total; amount = its yearly cost.
 * Sorted by amount, largest first. Only ACTIVE subscriptions are considered.
 */
export function insights(
  subs: readonly Subscription[],
  changes: readonly PriceChange[],
  base: Currency,
  rates: ExchangeRateProvider,
  now: Date,
  budget?: { amount: number; currency: Currency },
): Insight[] {
  const active = subs.filter((s) => s.status === "ACTIVE");
  const out: Insight[] = [];
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  for (const s of active) {
    if (s.trialEndsAt === undefined) continue;
    const end = Date.parse(s.trialEndsAt);
    if (end >= now.getTime() && end < today + (TRIAL_WARNING_DAYS + 1) * DAY) {
      out.push({ type: "TRIAL_ENDING", subscriptionIds: [s.id], amount: round2(yearly(s, base, rates)), baseCurrency: base, date: s.trialEndsAt.slice(0, 10) });
    }
  }

  const total = monthlyTotal(active, base, rates);
  if (budget) {
    const b = budgetStatus(budget, total, base, rates);
    if (b.status === "EXCEEDED") {
      const r = rates.rate(budget.currency, base);
      const limit = new Exact(budget.amount).mul(r.numerator.toString()).div(r.denominator.toString());
      out.push({ type: "BUDGET_EXCEEDED", subscriptionIds: [], amount: round2(total.minus(limit).mul(12)), baseCurrency: base });
    }
  }

  for (const c of changes) {
    const s = active.find((x) => x.id === c.subscriptionId);
    if (!s || c.newPrice <= c.oldPrice || c.currency !== s.currency || c.newPrice !== s.price) continue;
    const f = convertFraction(c.newPrice - c.oldPrice, c.currency, base, rates, s.billingCycle === "YEARLY" ? 12 : 1);
    out.push({
      type: "PRICE_INCREASE", subscriptionIds: [s.id], amount: round2(f.numerator.mul(12).div(f.denominator)), baseCurrency: base,
      oldPrice: c.oldPrice, newPrice: c.newPrice, currency: c.currency,
    });
  }

  const byCategory = new Map<Category, Subscription[]>();
  for (const s of active) if (s.category !== "OTHER") byCategory.set(s.category, [...(byCategory.get(s.category) ?? []), s]);
  for (const [category, list] of byCategory) {
    if (list.length < 2) continue;
    const costs = list.map((s) => yearly(s, base, rates));
    const cheapest = costs.reduce((a, b) => (b.lt(a) ? b : a));
    const sum = costs.reduce((a, b) => a.plus(b), new Exact(0));
    out.push({ type: "SAME_CATEGORY", subscriptionIds: list.map((s) => s.id), amount: round2(sum.minus(cheapest)), baseCurrency: base, category });
  }

  if (active.length >= 2 && total.gt(0)) {
    for (const s of active) {
      const f = monthlyFraction(s, base, rates);
      const share = f.numerator.div(f.denominator).mul(100).div(total);
      if (share.gt(HIGH_SHARE_PERCENT)) {
        out.push({ type: "HIGH_SHARE", subscriptionIds: [s.id], amount: round2(yearly(s, base, rates)), baseCurrency: base, sharePercent: share.toDecimalPlaces(1).toNumber() });
      }
    }
  }

  return out.sort((a, b) => b.amount - a.amount || a.type.localeCompare(b.type));
}

/** Insight Service: savings suggestions for one user. */
export class InsightService {
  constructor(
    private readonly repo: SubscriptionRepository,
    private readonly rates: ExchangeRateProvider,
    private readonly budgets: BudgetRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  list(userId: string, base: Currency): Insight[] {
    return insights(this.repo.findByUser(userId, "ACTIVE"), this.repo.findPriceChanges(userId), base, this.rates, this.now(), this.budgets.find(userId));
  }
}

