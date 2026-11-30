import type { AppData } from "../hooks";
import { useI18n } from "../i18n";
import { formatMoney } from "../lib/money";
import { BudgetCard } from "./BudgetCard";
import { CategoryChart } from "./CategoryChart";
import { ForecastChart } from "./ForecastChart";
import { Insights } from "./Insights";
import { Reminders } from "./Reminders";

interface Props { data: AppData; onBudget: () => void; onRemoveBudget: () => void }

/**
 * US-03 / feature 1: dashboard. Total monthly expense of ACTIVE subscriptions in the chosen base
 * currency (from the API), budget (feature 7), split by category (1), 12-month forecast (5),
 * upcoming payments and trials (3) and the savings assistant (4).
 */
export function Dashboard({ data, onBudget, onRemoveBudget }: Props) {
  const { t, locale } = useI18n();
  const { summary, subs, forecast, insights } = data;
  const count = (s: "PAUSED" | "CANCELLED") => subs.filter((x) => x.status === s).length;
  const money = (n: number) => formatMoney(n, locale, summary.baseCurrency);
  return (
    <div className="dash-stack">
      <section className="grid dash" aria-label={t("dashboard.title")}>
        <article className="card hero">
          <div className="label">{t("dashboard.total")}</div>
          <div className="amount" data-testid="total">{money(summary.totalMonthlyExpense)}</div>
          <p className="hint">{t("dashboard.totalHint")}</p>
          {summary.totalYearlyExpense !== undefined && (
            <p className="hint strong" data-testid="yearly">{t("dashboard.yearly", { amount: money(summary.totalYearlyExpense) })}</p>
          )}
          <p className="rates">{t("dashboard.rates")}</p>
        </article>
        <div className="side">
          <div className="stats">
            <article className="card stat green"><div className="label">{t("dashboard.activeCount")}</div><div className="value" data-testid="active-count">{summary.activeSubscriptionsCount}</div></article>
            <article className="card stat amber"><div className="label">{t("dashboard.pausedCount")}</div><div className="value">{count("PAUSED")}</div></article>
            <article className="card stat slate"><div className="label">{t("dashboard.cancelledCount")}</div><div className="value">{count("CANCELLED")}</div></article>
          </div>
          <BudgetCard status={summary.budget} currency={summary.baseCurrency} onSet={onBudget} onRemove={onRemoveBudget} />
        </div>
      </section>
      <section className="grid two">
        <CategoryChart data={summary.byCategory ?? []} currency={summary.baseCurrency} />
        <ForecastChart forecast={forecast} />
      </section>
      <section className="grid two">
        <Reminders forecast={forecast} subs={subs} />
        <Insights items={insights} subs={subs} />
      </section>
    </div>
  );
}
