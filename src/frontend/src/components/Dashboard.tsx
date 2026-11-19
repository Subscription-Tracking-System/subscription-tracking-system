import type { DashboardSummary, Subscription } from "../api/types";
import { useI18n } from "../i18n";
import { formatDate, formatMoney } from "../lib/money";

interface Props { summary: DashboardSummary; subs: Subscription[]; onViewAll: () => void }

/** US-03: total monthly expense of ACTIVE subscriptions in the chosen base currency (value comes from the API). */
export function Dashboard({ summary, subs, onViewAll }: Props) {
  const { t, locale } = useI18n();
  const count = (s: Subscription["status"]) => subs.filter((x) => x.status === s).length;
  const upcoming = subs.filter((s) => s.status === "ACTIVE").sort((a, b) => a.renewalDate.localeCompare(b.renewalDate)).slice(0, 4);
  return (
    <section className="grid dash" aria-label={t("dashboard.title")}>
      <article className="card hero">
        <div className="label">{t("dashboard.total")}</div>
        <div className="amount" data-testid="total">{formatMoney(summary.totalMonthlyExpense, locale, summary.baseCurrency)}</div>
        <p className="hint">{t("dashboard.totalHint")}</p>
        <p className="rates">{t("dashboard.rates")}</p>
      </article>
      <div className="side">
        <div className="stats">
          <article className="card stat green"><div className="label">{t("dashboard.activeCount")}</div><div className="value" data-testid="active-count">{summary.activeSubscriptionsCount}</div></article>
          <article className="card stat amber"><div className="label">{t("dashboard.pausedCount")}</div><div className="value">{count("PAUSED")}</div></article>
          <article className="card stat slate"><div className="label">{t("dashboard.cancelledCount")}</div><div className="value">{count("CANCELLED")}</div></article>
        </div>
        <article className="card upcoming">
          <h2>{t("dashboard.upcoming")}</h2>
          {upcoming.length === 0 && <p className="help">{t("dashboard.upcomingEmpty")}</p>}
          {upcoming.map((s) => (
            <div className="up-row" key={s.id}>
              <span className="up-name">{s.name}</span>
              <span className="up-meta">{formatDate(s.renewalDate, locale)} · {formatMoney(s.price, locale, s.currency)}</span>
            </div>
          ))}
          <button type="button" className="link-btn" onClick={onViewAll}>{t("dashboard.viewAll")} →</button>
        </article>
      </div>
    </section>
  );
}
