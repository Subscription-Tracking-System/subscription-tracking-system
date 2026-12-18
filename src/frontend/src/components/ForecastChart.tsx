import type { Forecast } from "../api/types";
import { useI18n } from "../i18n";
import { monthLabel } from "../lib/dates";
import { formatMoney } from "../lib/money";

/** Feature 5: planned payments for the next 12 months as bars (values from GET /dashboard/forecast). */
export function ForecastChart({ forecast }: { forecast: Forecast }) {
  const { t, locale } = useI18n();
  const max = Math.max(...forecast.months.map((m) => m.total), 0);
  const money = (n: number) => formatMoney(n, locale, forecast.baseCurrency);
  // US-10 (SRS v0.6): name the 12 calendar months so the total can be checked against them.
  const first = forecast.months[0]?.month;
  const last = forecast.months[forecast.months.length - 1]?.month;
  // UI refresh: the current month and the most expensive month are highlighted, the peak is labelled.
  const peak = max > 0 ? forecast.months.findIndex((m) => m.total === max) : -1;
  return (
    <article className="card chart-card" aria-labelledby="fc-title">
      <h2 className="section-title" id="fc-title">{t("forecast.title")}</h2>
      <p className="fc-total" data-testid="forecast-total">{t("forecast.total", { amount: money(forecast.total) })}</p>
      {first && last && <p className="help" data-testid="forecast-period">{t("forecast.period", { from: monthLabel(first, locale), to: monthLabel(last, locale) })}</p>}
      <div className="bars" aria-hidden="true">
        {forecast.months.map((m, i) => (
          <div className={`bar-col${i === 0 ? " now" : ""}${i === peak ? " peak" : ""}`} key={m.month} title={`${monthLabel(m.month, locale)}: ${money(m.total)}`}>
            <div className="bar-track">
              <div className="bar" style={{ height: `${max > 0 ? Math.max((m.total / max) * 100, m.total > 0 ? 3 : 0) : 0}%` }}>
                <span className="bar-tip">{money(m.total)}</span>
              </div>
            </div>
            <span className="bar-label">{monthLabel(m.month, locale, "short")}</span>
          </div>
        ))}
      </div>
      <p className="help">{t("forecast.hint")}</p>
      {/* #193: a table ignores width:1px and grows to its content, so with a wider fallback font it made the
          page wider than 320 px. The hidden box is a wrapper; the table inside keeps its table semantics. */}
      <div className="sr-only">
        <table>
          <caption>{t("forecast.title")}</caption>
          <thead><tr><th scope="col">{t("forecast.month")}</th><th scope="col">{t("forecast.amount")}</th></tr></thead>
          <tbody>{forecast.months.map((m) => <tr key={m.month}><td>{monthLabel(m.month, locale)}</td><td>{money(m.total)}</td></tr>)}</tbody>
        </table>
      </div>
    </article>
  );
}
