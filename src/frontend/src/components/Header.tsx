import { CURRENCIES, type Currency } from "../api/types";
import { useI18n } from "../i18n";
import { LangSwitch } from "./LangSwitch";
import { Logo } from "./Logo";

export type View = "dashboard" | "subscriptions" | "calendar" | "simulator";
export const VIEWS: readonly View[] = ["dashboard", "subscriptions", "calendar", "simulator"];

interface Props { view: View; onView: (v: View) => void; base: Currency; onBase: (c: Currency) => void }

export function Header({ view, onView, base, onBase }: Props) {
  const { t } = useI18n();
  return (
    <header className="topbar">
      <div className="wrap">
        <div className="brand"><span className="logo" aria-hidden="true"><Logo /></span><span className="brand-name">{t("app.name")}</span></div>
        <nav className="nav" aria-label={t("nav.label")}>
          {VIEWS.map((v) => (
            <button type="button" key={v} aria-current={view === v ? "page" : undefined} onClick={() => onView(v)}>{t(`nav.${v}`)}</button>
          ))}
        </nav>
        <div className="controls">
          <LangSwitch />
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
