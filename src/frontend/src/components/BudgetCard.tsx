import type { BudgetStatus, Currency } from "../api/types";
import { useI18n } from "../i18n";
import { formatMoney } from "../lib/money";

interface Props { status?: BudgetStatus; currency: Currency; onSet: () => void; onRemove: () => void }

/**
 * Feature 7: monthly budget with a ring and a bar and a warning from 80% (values from the summary).
 * Colours follow SRS v0.6 US-11 and #79: green below 80%, orange from 80% to 100%, red above 100%.
 */
export function BudgetCard({ status, currency, onSet, onRemove }: Props) {
  const { t, locale } = useI18n();
  const money = (n: number) => formatMoney(n, locale, currency);
  if (!status) {
    return (
      <article className="card budget" aria-labelledby="bd-title">
        <h2 className="section-title" id="bd-title">{t("budget.title")}</h2>
        <p className="help">{t("budget.none")}</p>
        <button type="button" className="btn ghost small" onClick={onSet}>{t("budget.set")}</button>
      </article>
    );
  }
  const pct = Math.min(status.usedPercent, 100);
  // #104: aria-valuenow stays within 0..100; aria-valuetext and the alert still give the real value (e.g. 101%).
  const now = Math.min(Math.round(status.usedPercent), 100);
  // Whole percent inside the small ring so it always fits (the bar's aria-valuetext keeps the decimals).
  const percentText = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(status.usedPercent / 100);
  const R = 26;
  const C = 2 * Math.PI * R;
  return (
    <article className={`card budget ${status.status}`} aria-labelledby="bd-title" data-testid="budget">
      <div className="budget-head">
        <h2 className="section-title" id="bd-title">{t("budget.title")}</h2>
        <div className="budget-actions">
          <button type="button" className="btn ghost small" onClick={onSet}>{t("budget.edit")}</button>
          <button type="button" className="btn ghost small" onClick={onRemove}>{t("budget.remove")}</button>
        </div>
      </div>
      <div className="budget-body">
        {/* #79: the ring repeats the meter visually; the meter below is the accessible value. */}
        <svg className="budget-ring" viewBox="0 0 64 64" width="72" height="72" aria-hidden="true" data-testid="budget-ring" data-level={status.status}>
          <circle className="ring-track" cx="32" cy="32" r={R} />
          <circle className="ring-fill" cx="32" cy="32" r={R} strokeDasharray={`${(C * pct) / 100} ${C}`} transform="rotate(-90 32 32)" />
          <text x="32" y="32" className="ring-text" textAnchor="middle" dominantBaseline="central">{percentText}</text>
        </svg>
        <div className="budget-text">
          <p className="budget-line"><strong>{t("budget.spentOf", { spent: money(status.spent), limit: money(status.limit) })}</strong></p>
          <p className="budget-sub">
            {status.remaining >= 0 ? t("budget.remaining", { amount: money(status.remaining) }) : t("budget.over", { amount: money(-status.remaining) })}
          </p>
        </div>
      </div>
      <div className="meter" role="meter" aria-label={t("budget.meter")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={now} aria-valuetext={`${status.usedPercent}%`}>
        <div className="meter-fill" style={{ width: `${pct}%` }} />
      </div>
      {status.status === "OK"
        ? <p className="help">{t("budget.hint")}</p>
        : <p className="budget-alert" role="alert">{t(`budget.${status.status}`, { percent: status.usedPercent.toLocaleString(locale) })}</p>}
    </article>
  );
}
