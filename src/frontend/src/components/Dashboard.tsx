import { useRef, useState } from "react";
import type { AppData } from "../hooks";
import { useI18n } from "../i18n";
import { useCountUp } from "../lib/motion";
import { useThumb } from "../lib/useThumb";
import { formatMoney } from "../lib/money";
import { BudgetCard } from "./BudgetCard";
import { CategoryChart } from "./CategoryChart";
import { ForecastChart } from "./ForecastChart";
import { Insights } from "./Insights";
import { MonthCard } from "./MonthCard";
import { Reminders } from "./Reminders";
import { RenewalStrip } from "./RenewalStrip";

interface Props {
  data: AppData;
  onBudget: () => void;
  onRemoveBudget: () => void;
  /** Account e-mail for the greeting (null for the Sprint 1 test tokens). */
  email?: string | null;
  /** Open the simulator with these subscriptions switched off (savings assistant actions). */
  onSimulate?: (ids: string[]) => void;
  /** Open the yearly summary card (item 12). */
  onSummary?: () => void;
}

/** Small line of the 12 forecast month totals (API values), drawn only. */
export function Sparkline({ values, className = "spark" }: { values: number[]; className?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values), min = Math.min(...values);
  const W = 120, H = 36, pad = 3;
  const pts = values.map((v, i) => [pad + (i * (W - 2 * pad)) / (values.length - 1), H - pad - (max === min ? (H - 2 * pad) / 2 : ((v - min) / (max - min)) * (H - 2 * pad))]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x!.toFixed(1)} ${y!.toFixed(1)}`).join(" ");
  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" focusable="false">
      <path d={`${d} L${W - pad} ${H} L${pad} ${H} Z`} className="spark-fill" />
      <path d={d} className="spark-line" />
    </svg>
  );
}

/** "furkan.ugurlu@…" -> "Furkan" (the part before the first dot, underscore or digit). */
export function firstName(email: string | null | undefined): string | null {
  const local = email?.split("@")[0]?.split(/[._\-+0-9]/)[0];
  if (!local) return null;
  return local.charAt(0).toLocaleUpperCase() + local.slice(1);
}

/** Morning 05–12, afternoon 12–18, evening otherwise (local time of the browser). */
export const greetingKey = (hour: number): "greet.morning" | "greet.afternoon" | "greet.evening" =>
  hour >= 5 && hour < 12 ? "greet.morning" : hour >= 12 && hour < 18 ? "greet.afternoon" : "greet.evening";

/**
 * US-03 / feature 1: dashboard. Total monthly expense of ACTIVE subscriptions in the chosen base
 * currency (from the API), budget (feature 7), split by category (1), 12-month forecast (5),
 * upcoming payments and trials (3) and the savings assistant (4).
 * UI refresh: greeting, "this month" ring (item 1), yearly and daily view of the total (item 2) and the
 * 30-day renewal strip (item 4). Every amount shown comes from the API.
 */
export function Dashboard({ data, onBudget, onRemoveBudget, email, onSimulate, onSummary }: Props) {
  const { t, locale } = useI18n();
  const { summary, subs, forecast, insights } = data;
  const count = (s: "PAUSED" | "CANCELLED") => subs.filter((x) => x.status === s).length;
  const money = (n: number) => formatMoney(n, locale, summary.baseCurrency);
  const name = firstName(email);
  const hello = t(greetingKey(new Date().getHours()));
  // Items 19–20: monthly / yearly switch on the hero; both figures come from GET /dashboard/summary.
  const hasYearly = summary.totalYearlyExpense !== undefined;
  const [period, setPeriod] = useState<"month" | "year">("month");
  const yearMode = period === "year" && hasYearly;
  const heroValue = yearMode ? summary.totalYearlyExpense! : summary.totalMonthlyExpense;
  const counting = useCountUp(heroValue, period);
  const periodRef = useRef<HTMLDivElement>(null);
  const periodThumb = useThumb(periodRef, period);
  return (
    <div className="dash-stack">
      <div className="greet-row">
        <p className="greet" data-testid="greeting">{name ? t("greet.withName", { hello, name }) : hello}</p>
        {onSummary && (
          <button type="button" className="btn ghost small summary-btn" onClick={onSummary}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M12 3l2.6 5.6L20 9.3l-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.4-.7z" /></svg>
            {t("wrapped.open", { year: new Date().getFullYear() })}
          </button>
        )}
      </div>
      <section className="grid dash3" aria-label={t("dashboard.title")}>
        <article className="card hero">
          <div className="hero-top">
            <div className="label">{t(yearMode ? "dashboard.totalYear" : "dashboard.total")}</div>
            {hasYearly && (
              <div className={`period-switch seg-slide${periodThumb ? " has-thumb" : ""}`} role="group" aria-label={t("period.label")} ref={periodRef}>
                {periodThumb && <span className="seg-thumb" style={periodThumb} aria-hidden="true" />}
                <button type="button" aria-pressed={period === "month"} onClick={() => setPeriod("month")}>{t("period.month")}</button>
                <button type="button" aria-pressed={period === "year"} onClick={() => setPeriod("year")}>{t("period.year")}</button>
              </div>
            )}
          </div>
          <div className="amount-wrap">
            {/* The API value is always in the DOM; the count-up is drawn over it and hidden from assistive tech. */}
            <div className={`amount${counting !== null ? " counting" : ""}`} data-testid={yearMode ? "total-yearly" : "total"}>{money(heroValue)}</div>
            {counting !== null && <div className="amount amount-anim" aria-hidden="true">{money(counting)}</div>}
          </div>
          <p className="hint">{t(yearMode ? "dashboard.totalYearHint" : "dashboard.totalHint")}</p>
          {hasYearly && (
            <div className="reality">
              {yearMode
                ? <p className="hint strong" data-testid="monthly">{t("dashboard.monthly", { amount: money(summary.totalMonthlyExpense) })}</p>
                : <p className="hint strong" data-testid="yearly">{t("dashboard.yearly", { amount: money(summary.totalYearlyExpense!) })}</p>}
              <p className="hint" data-testid="daily">{t("dashboard.daily", { amount: money(Math.round((summary.totalYearlyExpense! / 365) * 100) / 100) })}</p>
            </div>
          )}
          <Sparkline values={forecast.months.map((m) => m.total)} className="spark hero-spark" />
          <p className="rates">{t("dashboard.rates")}</p>
        </article>
        <MonthCard forecast={forecast} />
        <BudgetCard status={summary.budget} currency={summary.baseCurrency} onSet={onBudget} onRemove={onRemoveBudget} />
      </section>
      <div className="stats">
        <article className="card stat green"><svg className="stat-ico" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg><div className="label">{t("dashboard.activeCount")}</div><div className="value" data-testid="active-count">{summary.activeSubscriptionsCount}</div></article>
        <article className="card stat amber"><svg className="stat-ico" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4H6v16h4zM18 4h-4v16h4z" /></svg><div className="label">{t("dashboard.pausedCount")}</div><div className="value">{count("PAUSED")}</div></article>
        <article className="card stat slate"><svg className="stat-ico" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg><div className="label">{t("dashboard.cancelledCount")}</div><div className="value">{count("CANCELLED")}</div></article>
      </div>
      <RenewalStrip forecast={forecast} subs={subs} />
      <section className="grid two">
        <CategoryChart data={summary.byCategory ?? []} currency={summary.baseCurrency} />
        <ForecastChart forecast={forecast} />
      </section>
      <section className="grid two">
        <Reminders forecast={forecast} subs={subs} />
        <Insights items={insights} subs={subs} onSimulate={onSimulate} />
      </section>
    </div>
  );
}
