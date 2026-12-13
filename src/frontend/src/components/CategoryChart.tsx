import { useState } from "react";
import type { CategoryTotal, Currency } from "../api/types";
import { useI18n } from "../i18n";
import { formatMoney } from "../lib/money";

interface Props { data: CategoryTotal[]; currency: Currency }

const R = 52;
const C = 2 * Math.PI * R;

/** Feature 1: monthly spending by category as a donut with a legend (values from GET /dashboard/summary). */
export function CategoryChart({ data, currency }: Props) {
  const { t, locale } = useI18n();
  const total = data.reduce((s, d) => s + d.monthlyTotal, 0);
  // Item 22: the hovered category grows and is named in the centre with its API amount.
  const [active, setActive] = useState<string | null>(null);
  const act = data.find((d) => d.category === active);
  const pct = (d: CategoryTotal) => Math.round((d.monthlyTotal / total) * 100);
  let offset = 0;
  return (
    <article className="card chart-card" aria-labelledby="cat-title">
      <h2 className="section-title" id="cat-title">{t("categories.title")}</h2>
      {data.length === 0 || total === 0 ? <p className="help">{t("categories.empty")}</p> : (
        <div className="donut-wrap">
          <div className="donut-box">
          <svg viewBox="0 0 140 140" className="donut" role="img" aria-label={t("categories.chart")}>
            <circle cx="70" cy="70" r={R} className="donut-track" />
            {data.map((d) => {
              const len = (d.monthlyTotal / total) * C;
              const seg = (
                <circle key={d.category} cx="70" cy="70" r={R} className={`donut-seg cat-${d.category}${active === d.category ? " on" : ""}${active && active !== d.category ? " dim" : ""}`}
                  onMouseEnter={() => setActive(d.category)} onMouseLeave={() => setActive(null)}
                  strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)">
                  <title>{`${t(`category.${d.category}`)}: ${formatMoney(d.monthlyTotal, locale, currency)}`}</title>
                </circle>
              );
              offset += len;
              return seg;
            })}
          </svg>
          {act && (
            <div className="donut-center" aria-hidden="true">
              <span className="dc-name">{t(`category.${act.category}`)}</span>
              <span className="dc-val">{formatMoney(act.monthlyTotal, locale, currency)}</span>
              <span className="dc-pct">{t("categories.share", { pct: new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(pct(act) / 100) })}</span>
            </div>
          )}
          </div>
          <ul className="legend" onMouseLeave={() => setActive(null)}>
            {data.map((d) => (
              <li key={d.category} className={active === d.category ? "on" : undefined} onMouseEnter={() => setActive(d.category)}>
                <span className={`dot cat-${d.category}`} aria-hidden="true" />
                <span className="legend-name">{t(`category.${d.category}`)}</span>
                <span className="legend-val">{formatMoney(d.monthlyTotal, locale, currency)}</span>
                <span className="legend-pct">{pct(d)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
