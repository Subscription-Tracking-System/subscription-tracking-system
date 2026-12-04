import type { BudgetStatus, Currency } from "../api/types";
import { useI18n } from "../i18n";
import { formatMoney } from "../lib/money";

interface Props { status?: BudgetStatus; currency: Currency; onSet: () => void; onRemove: () => void }

/** Feature 7: monthly budget with a progress bar and a warning from 80% (values from the summary). */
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
  return (
    <article className={`card budget ${status.status}`} aria-labelledby="bd-title" data-testid="budget">
      <div className="budget-head">
        <h2 className="section-title" id="bd-title">{t("budget.title")}</h2>
        <div className="budget-actions">
          <button type="button" className="btn ghost small" onClick={onSet}>{t("budget.edit")}</button>
          <button type="button" className="btn ghost small" onClick={onRemove}>{t("budget.remove")}</button>
        </div>
      </div>
      <p className="budget-line"><strong>{t("budget.spentOf", { spent: money(status.spent), limit: money(status.limit) })}</strong></p>
      <div className="meter" role="meter" aria-label={t("budget.meter")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(status.usedPercent)} aria-valuetext={`${status.usedPercent}%`}>
        <div className="meter-fill" style={{ width: `${pct}%` }} />
      </div>
      <p className="budget-sub">
        {status.remaining >= 0 ? t("budget.remaining", { amount: money(status.remaining) }) : t("budget.over", { amount: money(-status.remaining) })}
      </p>
      {status.status === "OK"
        ? <p className="help">{t("budget.hint")}</p>
        : <p className="budget-alert" role="alert">{t(`budget.${status.status}`, { percent: status.usedPercent.toLocaleString(locale) })}</p>}
    </article>
  );
}
