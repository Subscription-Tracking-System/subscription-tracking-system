import type { Forecast, Subscription } from "../api/types";
import { useI18n } from "../i18n";
import { daysBetween, dayLabel, todayKey } from "../lib/dates";
import { formatMoney } from "../lib/money";

export const REMINDER_DAYS = 7;

interface Reminder { key: string; day: string; name: string; detail: string; trial: boolean }

/**
 * Feature 3: in-app reminders for the next 7 days (1, 3 and 7 days ahead are all covered) from the
 * forecast payments, plus free trials that end in that window. No e-mail or push messages.
 */
export function Reminders({ forecast, subs, today = todayKey() }: { forecast: Forecast; subs: Subscription[]; today?: string }) {
  const { t, locale } = useI18n();
  const soon = (day: string) => { const d = daysBetween(today, day); return d >= 0 && d <= REMINDER_DAYS; };
  const items: Reminder[] = [
    ...forecast.months.flatMap((m) => m.payments).filter((p) => soon(p.date)).map((p) => ({
      key: `${p.subscriptionId}-${p.date}`, day: p.date, name: p.name, trial: false,
      detail: formatMoney(p.amount, locale, forecast.baseCurrency),
    })),
    ...subs.filter((s) => s.status === "ACTIVE" && s.trialEndsAt && soon(s.trialEndsAt.slice(0, 10))).map((s) => ({
      key: `trial-${s.id}`, day: s.trialEndsAt!.slice(0, 10), name: s.name, trial: true, detail: t("reminders.trialEnds"),
    })),
  ].sort((a, b) => a.day.localeCompare(b.day) || Number(b.trial) - Number(a.trial));

  const when = (day: string) => {
    const d = daysBetween(today, day);
    return d === 0 ? t("reminders.today") : d === 1 ? t("reminders.tomorrow") : t("reminders.inDays", { n: d });
  };
  return (
    <article className="card upcoming" aria-labelledby="rm-title">
      <h2 id="rm-title">{t("reminders.title")}</h2>
      {items.length === 0 && <p className="help">{t("reminders.empty")}</p>}
      <ul className="plain">
        {items.map((r) => (
          <li className={`up-row${r.trial ? " trial" : ""}`} key={r.key}>
            <span className="when">{when(r.day)}</span>
            <span className="up-name">{r.name}</span>
            <span className="up-meta">{dayLabel(r.day, locale)} · {r.detail}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
