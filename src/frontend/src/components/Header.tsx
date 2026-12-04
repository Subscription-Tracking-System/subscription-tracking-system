import { CURRENCIES, type Currency } from "../api/types";
import { useI18n } from "../i18n";
import { LangSwitch } from "./LangSwitch";
import { Logo } from "./Logo";

export type View = "dashboard" | "subscriptions" | "calendar" | "simulator";
export const VIEWS: readonly View[] = ["dashboard", "subscriptions", "calendar", "simulator"];

interface Props { view: View; onView: (v: View) => void; base: Currency; onBase: (c: Currency) => void; onNotifications: () => void; email: string | null; onSignOut: () => void }

export function Header({ view, onView, base, onBase, onNotifications, email, onSignOut }: Props) {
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
          <button type="button" className="icon-btn" onClick={onNotifications} aria-label={t("notify.open")} title={t("notify.open")}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
          </button>
          <LangSwitch />
          <label className="field-inline">
            <span>{t("currency.base")}</span>
            <select className="select" value={base} onChange={(e) => onBase(e.target.value as Currency)}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <button type="button" className="icon-btn" onClick={onSignOut} aria-label={t("auth.logout")}
            title={`${t("auth.signedInAs", { email: email ?? t("auth.testUser") })} · ${t("auth.logout")}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
