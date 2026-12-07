import { EmptyCalendarArt } from "./Illustrations";
import { useState } from "react";
import type { Forecast } from "../api/types";
import { useI18n } from "../i18n";
import { dayLabel, monthLabel, todayKey, weekdayNames } from "../lib/dates";
import { formatMoney } from "../lib/money";
import { YearMap } from "./YearMap";
import { canAnimate } from "../lib/motion";

/**
 * Feature 3: payment calendar. A month grid (Monday first) with the planned payments of each day, from
 * GET /dashboard/forecast; the user can move through the 12 forecast months. Past days are marked.
 */
export function CalendarView({ forecast, today = todayKey() }: { forecast: Forecast; today?: string }) {
  const { t, locale } = useI18n();
  const [index, setIndex] = useState(0);
  const [peek, setPeek] = useState<string | null>(null);
  const month = forecast.months[Math.min(index, forecast.months.length - 1)]!;
  const [y, m] = month.month.split("-").map(Number) as [number, number];
  const first = new Date(Date.UTC(y, m - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7; // Monday = 0
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const key = (d: number) => `${month.month}-${String(d).padStart(2, "0")}`;
  const money = (n: number) => formatMoney(n, locale, forecast.baseCurrency);

  return (
    <section className="calendar" aria-labelledby="cal-month">
      <div className="cal-head card">
        <button type="button" className="btn ghost small" onClick={() => setIndex((i) => i - 1)} disabled={index === 0} aria-label={t("calendar.prev")}>‹</button>
        <div className="cal-title">
          <h2 id="cal-month" aria-live="polite">{monthLabel(month.month, locale)}</h2>
          <p data-testid="calendar-total">{t("calendar.monthTotal", { amount: money(month.total) })}</p>
        </div>
        <button type="button" className="btn ghost small" onClick={() => setIndex((i) => i + 1)} disabled={index >= forecast.months.length - 1} aria-label={t("calendar.next")}>›</button>
      </div>
      <div className="card cal-grid-card">
        <div className="cal-grid" role="grid" aria-labelledby="cal-month">
          <div role="row" className="cal-row">
            {weekdayNames(locale).map((w) => <div role="columnheader" key={w} className="cal-wd">{w}</div>)}
          </div>
          {Array.from({ length: cells.length / 7 }, (_, r) => (
            <div role="row" className="cal-row" key={r}>
              {cells.slice(r * 7, r * 7 + 7).map((d, c) => {
                if (d === null) return <div role="gridcell" className="cal-cell empty" key={c} />;
                const k = key(d);
                const pays = month.payments.filter((p) => p.date === k);
                const cls = ["cal-cell", k === today ? "today" : "", k < today ? "past" : "", pays.length ? "has" : ""].join(" ").trim();
                return (
                  <div role="gridcell" className={cls} key={c} aria-label={`${dayLabel(k, locale)}${pays.length ? `, ${t("calendar.payments", { n: pays.length })}` : ""}`} data-day={k}
                    onMouseEnter={pays.length ? () => setPeek(k) : undefined} onMouseLeave={pays.length ? () => setPeek(null) : undefined}>
                    <span className="cal-day">{d}</span>
                    {pays.slice(0, 2).map((p) => <span key={p.subscriptionId} className={`cal-pay cat-bg-${p.category}`} title={`${p.name} · ${money(p.amount)}`}>{p.name}</span>)}
                    {pays.length > 2 && <span className="cal-more">+{pays.length - 2}</span>}
                    {/* Hover preview of the day's payments (amounts from the forecast). Mouse only and
                        aria-hidden: the same payments are listed under the grid for everyone. */}
                    {peek === k && (
                      <div className={`cal-pop${c >= 4 ? " left" : ""}`} aria-hidden="true">
                        <p className="cal-pop-day">{dayLabel(k, locale)}</p>
                        <ul>{pays.map((p) => <li key={p.subscriptionId}><span className={`dot cat-bg-${p.category}`} />{p.name}<b>{money(p.amount)}</b></li>)}</ul>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        {month.payments.length === 0 ? <div className="empty-ill"><EmptyCalendarArt /><p className="help">{t("calendar.none")}</p></div> : (
          <ul className="plain">
            {month.payments.map((p) => (
              <li className={`up-row${p.date < today ? " past" : ""}`} key={`${p.subscriptionId}-${p.date}`}>
                <span className="when">{dayLabel(p.date, locale)}{p.date === today ? ` · ${t("calendar.today")}` : p.date < today ? ` · ${t("calendar.past")}` : ""}</span>
                <span className="up-name">{p.name}</span>
                <span className="up-meta">{t(`category.${p.category}`)} · {formatMoney(p.price, locale, p.currency)}{p.currency !== forecast.baseCurrency ? ` ≈ ${money(p.amount)}` : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {/* Year at a glance: picks a month for the grid above; the month title there is a live region. */}
      <YearMap forecast={forecast} selected={Math.min(index, forecast.months.length - 1)}
        onPick={(i) => { setIndex(i); setPeek(null); document.querySelector(".cal-head")?.scrollIntoView?.({ block: "start", behavior: canAnimate() ? "smooth" : "auto" }); }} />
    </section>
  );
}
