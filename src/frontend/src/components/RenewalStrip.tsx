import type { Forecast, Payment, Subscription } from "../api/types";
import { useI18n } from "../i18n";
import { dayLabel, daysBetween, todayKey } from "../lib/dates";
import { formatMoney } from "../lib/money";
import { useWhen } from "./MonthCard";

const DAYS = 30;

/** YYYY-MM-DD plus n days (UTC calendar arithmetic, like the forecast dates). */
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/**
 * UI refresh, item 4: the next 30 days as a strip. Each day is shaded by how many payments fall on it
 * (heat), and yearly renewals, the ones people forget, get a ring and a callout. Data: the payments of
 * the 12-month forecast (API); nothing is added up here.
 */
export function RenewalStrip({ forecast, subs }: { forecast: Forecast; subs: Subscription[] }) {
  const { t, locale } = useI18n();
  const when = useWhen();
  const today = todayKey();
  const cycle = (p: Payment) => subs.find((s) => s.id === p.subscriptionId)?.billingCycle;
  const all = forecast.months.flatMap((m) => m.payments).filter((p) => {
    const d = daysBetween(today, p.date.slice(0, 10));
    return d >= 0 && d < DAYS;
  });
  const byDay = new Map<string, Payment[]>();
  for (const p of all) byDay.set(p.date.slice(0, 10), [...(byDay.get(p.date.slice(0, 10)) ?? []), p]);
  const yearly = all.filter((p) => cycle(p) === "YEARLY");
  const wd = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });
  const money = (n: number) => formatMoney(n, locale, forecast.baseCurrency);

  return (
    <article className="card strip-card" aria-labelledby="strip-title">
      <div className="strip-head">
        <h2 className="section-title" id="strip-title">{t("strip.title")}</h2>
        <p className="help">{t("strip.count", { n: all.length })}</p>
      </div>
      <ol className="strip" data-testid="renewal-strip">
        {Array.from({ length: DAYS }, (_, i) => {
          const day = addDays(today, i);
          const items = byDay.get(day) ?? [];
          const heat = Math.min(items.length, 3);
          const hasYearly = items.some((p) => cycle(p) === "YEARLY");
          const label = items.length === 0
            ? t("strip.dayEmpty", { date: dayLabel(day, locale) })
            : t("strip.day", { date: dayLabel(day, locale), names: items.map((p) => `${p.name} ${money(p.amount)}`).join(", ") });
          return (
            <li key={day} className={`strip-day heat-${heat}${hasYearly ? " yearly" : ""}${i === 0 ? " today" : ""}`} title={label} data-day={day}>
              <span className="strip-wd" aria-hidden="true">{wd.format(new Date(`${day}T00:00:00Z`))}</span>
              <span className="strip-num" aria-hidden="true">{Number(day.slice(8))}</span>
              <span className="sr-only">{label}</span>
            </li>
          );
        })}
      </ol>
      <div className="strip-legend" aria-hidden="true">
        <span><i className="sw heat-1" />{t("strip.legendPayment")}</span>
        <span><i className="sw yearly" />{t("strip.legendYearly")}</span>
      </div>
      {yearly.length > 0 && (
        <ul className="plain strip-callouts" data-testid="yearly-callout">
          {yearly.map((p) => (
            <li key={`${p.subscriptionId}-${p.date}`}>
              {t("strip.yearlyCallout", { name: p.name, amount: money(p.amount), when: when(daysBetween(today, p.date.slice(0, 10))).toLocaleLowerCase(locale) })}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
