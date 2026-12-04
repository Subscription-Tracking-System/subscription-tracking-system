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
  let offset = 0;
  return (
    <article className="card chart-card" aria-labelledby="cat-title">
      <h2 className="section-title" id="cat-title">{t("categories.title")}</h2>
      {data.length === 0 || total === 0 ? <p className="help">{t("categories.empty")}</p> : (
        <div className="donut-wrap">
          <svg viewBox="0 0 140 140" className="donut" role="img" aria-label={t("categories.chart")}>
            <circle cx="70" cy="70" r={R} className="donut-track" />
            {data.map((d) => {
              const len = (d.monthlyTotal / total) * C;
              const seg = (
                <circle key={d.category} cx="70" cy="70" r={R} className={`donut-seg cat-${d.category}`}
                  strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)">
                  <title>{`${t(`category.${d.category}`)}: ${formatMoney(d.monthlyTotal, locale, currency)}`}</title>
                </circle>
              );
              offset += len;
              return seg;
            })}
          </svg>
          <ul className="legend">
            {data.map((d) => (
              <li key={d.category}>
                <span className={`dot cat-${d.category}`} aria-hidden="true" />
                <span className="legend-name">{t(`category.${d.category}`)}</span>
                <span className="legend-val">{formatMoney(d.monthlyTotal, locale, currency)}</span>
                <span className="legend-pct">{Math.round((d.monthlyTotal / total) * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
