import { useEffect, useState } from "react";
import type { Forecast, Payment } from "../api/types";
import { useI18n } from "../i18n";
import { daysBetween, monthLabel, todayKey } from "../lib/dates";
import { formatMoney } from "../lib/money";

/** "Today" / "Tomorrow" / "In 3 days" from the existing reminder texts. */
export function useWhen() {
  const { t } = useI18n();
  return (days: number) => (days <= 0 ? t("reminders.today") : days === 1 ? t("reminders.tomorrow") : t("reminders.inDays", { n: days }));
}

/** The first planned payment on or after today, from the 12-month forecast (API). */
export function nextPayment(forecast: Forecast, today = todayKey()): Payment | null {
  for (const m of forecast.months) for (const p of m.payments) if (p.date.slice(0, 10) >= today) return p;
  return null;
}

const R = 46;
const C = 2 * Math.PI * R;

/**
 * UI refresh, item 1: "This month" ring. The month's planned amount is the API forecast total for the
 * current month; the ring shows how many of this month's payments are behind us (counted, not summed:
 * Sprint 2 rule "the total is never computed in the UI"). Below it, the next payment and when it is due.
 */
export function MonthCard({ forecast }: { forecast: Forecast }) {
  const { t, locale } = useI18n();
  const when = useWhen();
  const today = todayKey();
  const month = forecast.months[0];
  const payments = month?.payments ?? [];
  const done = payments.filter((p) => p.date.slice(0, 10) < today).length;
  const share = payments.length === 0 ? 0 : done / payments.length;
  const next = nextPayment(forecast, today);
  // Draw the ring from empty on first show (no motion with reduced-motion; CSS handles the transition).
  const [drawn, setDrawn] = useState(0);
  useEffect(() => { const id = requestAnimationFrame(() => setDrawn(share)); return () => cancelAnimationFrame(id); }, [share]);
  const money = (n: number, c = forecast.baseCurrency) => formatMoney(n, locale, c);

  return (
    <article className="card month-card" aria-labelledby="month-title" data-testid="month-card">
      <div className="month-head">
        <h2 className="section-title" id="month-title">{t("month.title")}</h2>
        {month && <span className="month-name">{monthLabel(month.month, locale)}</span>}
      </div>
      <div className="month-body">
        <svg className="month-ring" viewBox="0 0 112 112" width="108" height="108" role="img"
          aria-label={t("month.ringLabel", { done, total: payments.length })}>
          <defs>
            <linearGradient id="month-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--primary-500)" /><stop offset="1" stopColor="var(--cat-CLOUD)" />
            </linearGradient>
          </defs>
          <circle className="month-track" cx="56" cy="56" r={R} />
          {drawn > 0 && <circle className="month-fill" cx="56" cy="56" r={R} strokeDasharray={`${C * drawn} ${C}`} transform="rotate(-90 56 56)" />}
          <text x="56" y="52" textAnchor="middle" className="month-count">{`${done}/${payments.length}`}</text>
          <text x="56" y="70" textAnchor="middle" className="month-sub">{t("month.paid")}</text>
        </svg>
        <div className="month-text">
          <p className="month-label">{t("month.planned")}</p>
          <p className="month-amount" data-testid="month-total">{money(month?.total ?? 0)}</p>
          {next ? (
            <p className="month-next" data-testid="month-next">
              <span className="month-next-label">{t("month.next")}</span>
              <strong>{next.name}</strong> · {money(next.amount)} · {when(daysBetween(today, next.date.slice(0, 10)))}
            </p>
          ) : <p className="help">{t("month.noNext")}</p>}
        </div>
      </div>
    </article>
  );
}
