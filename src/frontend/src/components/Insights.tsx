import type { Insight, Subscription } from "../api/types";
import { useI18n } from "../i18n";
import { dayLabel } from "../lib/dates";
import { formatMoney } from "../lib/money";

/** Feature 4: savings assistant. The API decides what to suggest; the UI words it in TR/EN. */
export function Insights({ items, subs }: { items: Insight[]; subs: Subscription[] }) {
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
      {items.length === 0 ? <p className="help">{t("insights.empty")}</p> : (
        <ul className="plain insight-list">
          {items.map((i, n) => <li key={`${i.type}-${n}`} className={`insight ${i.type}`} data-testid={`insight-${i.type}`}>{text(i)}</li>)}
        </ul>
      )}
    </article>
  );
}
