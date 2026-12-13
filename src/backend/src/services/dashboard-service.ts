import { convertFraction, Exact, FractionSum, round2, type ExactNumber } from "../domain/money.js";
import { monthKey, monthsFrom, paymentDaysInMonth } from "../domain/schedule.js";
import { notFound } from "../errors.js";
import type { ExchangeRateProvider } from "../rates/exchange-rate-provider.js";
import type { BudgetRepository } from "../repository/budget-repository.js";
import type { SubscriptionRepository } from "../repository/subscription-repository.js";
import type {
  Budget, BudgetStatus, Category, CategoryTotal, Currency, DashboardSummary, Forecast, ForecastMonth, Simulation, SimulationTotals, Subscription,
} from "../types.js";

/** Share of the budget from which the dashboard warns (feature: budget alarm). */
export const BUDGET_WARNING_PERCENT = 80;

/** Monthly equivalent of one subscription in `base` as an exact fraction (YEARLY / 12). */
export function monthlyFraction(s: Subscription, base: Currency, rates: ExchangeRateProvider) {
  return convertFraction(s.price, s.currency, base, rates, s.billingCycle === "YEARLY" ? 12 : 1);
}

/** Exact monthly total of the given subscriptions (callers pass ACTIVE ones). */
export function monthlyTotal(subs: readonly Subscription[], base: Currency, rates: ExchangeRateProvider): ExactNumber {
  const sum = new FractionSum();
  for (const s of subs) {
    const f = monthlyFraction(s, base, rates);
    sum.add(f.numerator, f.denominator);
  }
  return sum.value();
}

/** Budget compared with the monthly total, both in `base` (budget amount converted with the same rates). */
export function budgetStatus(budget: Budget, spent: ExactNumber, base: Currency, rates: ExchangeRateProvider): BudgetStatus {
  const r = rates.rate(budget.currency, base);
  const limit = new Exact(budget.amount).mul(r.numerator.toString()).div(r.denominator.toString());
  const used = spent.mul(100).div(limit);
  const status = spent.gt(limit) ? "EXCEEDED" : used.gte(BUDGET_WARNING_PERCENT) ? "WARNING" : "OK";
  return {
    limit: round2(limit),
    spent: round2(spent),
    remaining: round2(limit.minus(spent)),
    usedPercent: used.toDecimalPlaces(1).toNumber(),
    status,
  };
}

/**
 * Monthly total of the ACTIVE subscriptions in `base` (FR-07, FR-08, FR-10, BR-03, BR-04, NFR-REL-01,
 * NFR-REL-02), split by category, and compared with the budget if one is set.
 *  - MONTHLY counts once, YEARLY is divided by 12; every amount is converted with the provider's rate;
 *  - nothing is rounded on the way: one division at the end, 2 decimals half up.
 * Category totals are rounded on their own, so they can differ from the total by a cent.
 */
export function summarize(subs: readonly Subscription[], base: Currency, rates: ExchangeRateProvider, budget?: Budget): DashboardSummary {
  const active = subs.filter((s) => s.status === "ACTIVE");
  const total = monthlyTotal(active, base, rates);
  const categories = new Map<Category, Subscription[]>();
  for (const s of active) categories.set(s.category, [...(categories.get(s.category) ?? []), s]);
  const byCategory: CategoryTotal[] = [...categories]
    .map(([category, list]) => ({ category, monthlyTotal: round2(monthlyTotal(list, base, rates)), count: list.length }))
    .sort((a, b) => b.monthlyTotal - a.monthlyTotal || a.category.localeCompare(b.category));
  const summary: DashboardSummary = {
    totalMonthlyExpense: round2(total), baseCurrency: base, activeSubscriptionsCount: active.length, totalYearlyExpense: round2(total.mul(12)), byCategory,
  };
  if (budget) summary.budget = budgetStatus(budget, total, base, rates);
  return summary;
}

/**
 * 12-month forecast (feature 5) and payment calendar (feature 3): the payments that ACTIVE
 * subscriptions will make in each calendar month, starting with the current month. YEARLY prices are
 * placed in their renewal month (not divided by 12). Each payment amount is rounded for display; month
 * totals and the overall total are computed exactly and rounded once.
 */
export function forecast(subs: readonly Subscription[], base: Currency, rates: ExchangeRateProvider, now: Date, count: number): Forecast {
  const active = subs.filter((s) => s.status === "ACTIVE");
  const overall = new FractionSum();
  const months: ForecastMonth[] = monthsFrom(now, count).map(([y, m]) => {
    const sum = new FractionSum();
    const payments = active
      .flatMap((s) => paymentDaysInMonth(s, y, m).map((date) => ({ s, date })))
      .map(({ s, date }) => {
        const f = convertFraction(s.price, s.currency, base, rates);
        sum.add(f.numerator, f.denominator);
        return { subscriptionId: s.id, name: s.name, category: s.category, date, price: s.price, currency: s.currency, amount: round2(f.numerator.div(f.denominator)) };
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
    overall.addAll(sum);
    return { month: monthKey(y, m), total: round2(sum.value()), payments };
  });
  return { baseCurrency: base, months, total: round2(overall.value()) };
}

function totals(active: readonly Subscription[], base: Currency, rates: ExchangeRateProvider): SimulationTotals {
  const monthly = monthlyTotal(active, base, rates);
  return { monthly: round2(monthly), yearly: round2(monthly.mul(12)), activeSubscriptionsCount: active.length };
}

/**
 * Scenario simulator (feature 6): the monthly and yearly totals if the given subscriptions were
 * cancelled. Nothing is stored. Savings are computed exactly and rounded once.
 */
export function simulate(subs: readonly Subscription[], excludeIds: readonly string[], base: Currency, rates: ExchangeRateProvider): Simulation {
  const active = subs.filter((s) => s.status === "ACTIVE");
  const kept = active.filter((s) => !excludeIds.includes(s.id));
  const removed = active.filter((s) => excludeIds.includes(s.id));
  const saving = monthlyTotal(removed, base, rates);
  return {
    baseCurrency: base,
    current: totals(active, base, rates),
    simulated: totals(kept, base, rates),
    monthlySaving: round2(saving),
    yearlySaving: round2(saving.mul(12)),
  };
}

/** Dashboard Service (architecture.md, class diagram): summary, forecast and simulation for one user. */
export class DashboardService {
  constructor(
    private readonly repo: SubscriptionRepository,
    private readonly rates: ExchangeRateProvider,
    private readonly budgets?: BudgetRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  summary(userId: string, base: Currency): DashboardSummary {
    return summarize(this.repo.findByUser(userId, "ACTIVE"), base, this.rates, this.budgets?.find(userId));
  }

  forecast(userId: string, base: Currency, months: number): Forecast {
    return forecast(this.repo.findByUser(userId, "ACTIVE"), base, this.rates, this.now(), months);
  }

  /** Every id must belong to the user (404 otherwise, as for any other subscription operation). */
  simulate(userId: string, base: Currency, excludeIds: readonly string[]): Simulation {
    for (const id of excludeIds) if (!this.repo.findById(userId, id)) throw notFound();
    return simulate(this.repo.findByUser(userId, "ACTIVE"), excludeIds, base, this.rates);
  }
}
