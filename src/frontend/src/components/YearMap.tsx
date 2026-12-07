import type { Forecast } from "../api/types";
import { useI18n } from "../i18n";
import { monthLabel } from "../lib/dates";

interface Props {
  forecast: Forecast;
  /** Month shown in the calendar above. */
  selected: number;
  onPick: (index: number) => void;
}

/**
 * "Year at a glance": the 12 forecast months as small calendars, one dot per day, filled on days with
 * planned payments. Only counts payments from GET /dashboard/forecast; no amount is shown or computed.
 * Each month is a button (its text gives the name, e.g. "December 2026, 3 payments") that opens that
 * month in the calendar above; the dots are decoration.
 */
export function YearMap({ forecast, selected, onPick }: Props) {
  const { t, locale } = useI18n();
  const count = (n: number) => (n === 0 ? t("yearmap.none") : n === 1 ? t("yearmap.one") : t("yearmap.many", { n }));
  return (
    <section className="card year-map" aria-labelledby="ym-title">
      <h2 className="ym-title" id="ym-title">{t("yearmap.title")}</h2>
      <p className="help">{t("yearmap.hint")}</p>
      <ul className="ym-grid">
        {forecast.months.map((m, i) => {
          const [y, mo] = m.month.split("-").map(Number) as [number, number];
          const lead = (new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 6) % 7;
          const days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
          const perDay = new Map<number, number>();
          for (const p of m.payments) { const d = Number(p.date.slice(8, 10)); perDay.set(d, (perDay.get(d) ?? 0) + 1); }
          return (
            <li key={m.month}>
              <button type="button" className="ym-month" aria-current={i === selected ? "true" : undefined} onClick={() => onPick(i)} data-month={m.month}>
                <span className="ym-name">{monthLabel(m.month, locale)}</span>
                <span className="ym-dots" aria-hidden="true">
                  {Array.from({ length: lead }, (_, k) => <i key={`l${k}`} className="ym-dot blank" />)}
                  {Array.from({ length: days }, (_, k) => {
                    const n = perDay.get(k + 1) ?? 0;
                    return <i key={k} className={`ym-dot${n >= 2 ? " lv2" : n === 1 ? " lv1" : ""}`} />;
                  })}
                </span>
                <span className="ym-count">{count(m.payments.length)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
