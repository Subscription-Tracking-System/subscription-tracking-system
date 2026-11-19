import { CURRENCIES, type Currency, type Locale } from "../api/types";
import { useI18n } from "../i18n";

export type View = "dashboard" | "subscriptions";

interface Props { view: View; onView: (v: View) => void; base: Currency; onBase: (c: Currency) => void }

export function Header({ view, onView, base, onBase }: Props) {
  const { t, locale, setLocale } = useI18n();
  const langBtn = (l: Locale, label: string, lang: string) => (
    <button type="button" lang={lang} aria-pressed={locale === l} onClick={() => setLocale(l)}>{label}</button>
  );
  return (
    <header className="topbar">
      <div className="wrap">
        <div className="brand"><span className="logo" aria-hidden="true">▦</span><span className="brand-name">{t("app.name")}</span></div>
        <nav className="nav" aria-label="Main">
          <button type="button" aria-current={view === "dashboard" ? "page" : undefined} onClick={() => onView("dashboard")}>{t("nav.dashboard")}</button>
          <button type="button" aria-current={view === "subscriptions" ? "page" : undefined} onClick={() => onView("subscriptions")}>{t("nav.subscriptions")}</button>
        </nav>
        <div className="controls">
          <div className="seg" role="group" aria-label={t("lang.label")}>
            {langBtn("tr-TR", "TR", "tr")}
            {langBtn("en-US", "EN", "en")}
          </div>
          <label className="field-inline">
            <span>{t("currency.base")}</span>
            <select className="select" value={base} onChange={(e) => onBase(e.target.value as Currency)}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>
      </div>
    </header>
  );
}
