import { NoInsightsArt } from "./Illustrations";
import type { Insight, Subscription } from "../api/types";
import { useI18n } from "../i18n";
import { dayLabel } from "../lib/dates";
import { formatMoney } from "../lib/money";

const ICON: Record<Insight["type"], JSX.Element> = {
  TRIAL_ENDING: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M9 2h6" /></>,
  BUDGET_EXCEEDED: <><path d="M12 3 2 21h20z" /><path d="M12 10v4M12 17.5v.5" /></>,
  PRICE_INCREASE: <><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
  SAME_CATEGORY: <><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /><path d="M7 11v4a2 2 0 0 0 2 2h4" /></>,
  HIGH_SHARE: <><path d="M21 12A9 9 0 1 1 12 3v9z" /><path d="M15 3.5A9 9 0 0 1 20.5 9H15z" /></>,
};

/** Which subscriptions to switch off in the simulator for a suggestion (none for the budget alert). */
export const simulateIds = (i: Insight): string[] => {
  if (i.type === "BUDGET_EXCEEDED") return [];
  if (i.type === "SAME_CATEGORY") return i.subscriptionIds.slice(-1);
  return i.subscriptionIds.slice(0, 1);
};

/**
 * Feature 4: savings assistant. The API decides what to suggest (rule-based, US-13); the UI words it
 * in TR/EN. UI refresh (item 7): an icon per rule and "Try in simulator", which opens the scenario
 * simulator with the subscription switched off, so the saving is computed by the API.
 */
export function Insights({ items, subs, onSimulate }: { items: Insight[]; subs: Subscription[]; onSimulate?: (ids: string[]) => void }) {
  const { t, locale } = useI18n();
  const name = (id: string) => subs.find((s) => s.id === id)?.name ?? id;
  const text = (i: Insight) => {
    const amount = formatMoney(i.amount, locale, i.baseCurrency);
    const first = name(i.subscriptionIds[0] ?? "");
    switch (i.type) {
      case "TRIAL_ENDING": return t("insight.TRIAL_ENDING", { name: first, date: dayLabel(i.date!, locale), amount });
      case "BUDGET_EXCEEDED": return t("insight.BUDGET_EXCEEDED", { amount });
      case "PRICE_INCREASE": return t("insight.PRICE_INCREASE", {
        name: first, old: formatMoney(i.oldPrice!, locale, i.currency!), new: formatMoney(i.newPrice!, locale, i.currency!), amount,
      });
      case "SAME_CATEGORY": return t("insight.SAME_CATEGORY", {
        count: i.subscriptionIds.length, category: t(`category.${i.category!}`), names: i.subscriptionIds.map(name).join(", "), amount,
      });
      case "HIGH_SHARE": return t("insight.HIGH_SHARE", { name: first, percent: i.sharePercent!.toLocaleString(locale), amount });
    }
  };
  return (
    <article className="card insights" aria-labelledby="in-title">
      <h2 className="section-title" id="in-title">{t("insights.title")}</h2>
      {items.length === 0 ? <div className="empty-ill"><NoInsightsArt /><p className="help">{t("insights.empty")}</p></div> : (
        <ul className="plain insight-list">
          {items.map((i, n) => (
            <li key={`${i.type}-${n}`} className={`insight ${i.type}`}>
              <svg className="insight-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{ICON[i.type]}</svg>
              <span className="insight-text" data-testid={`insight-${i.type}`}>{text(i)}</span>
              {onSimulate && simulateIds(i).length > 0 && (
                <button type="button" className="link-btn insight-act" onClick={() => onSimulate(simulateIds(i))}>{t("insights.simulate")}</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
