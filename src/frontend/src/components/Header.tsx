import { useEffect, useState } from "react";
import { CURRENCIES, type Currency } from "../api/types";
import { useI18n } from "../i18n";
import { useTheme } from "../lib/theme";
import { LangSwitch } from "./LangSwitch";
import { Logo } from "./Logo";

export type View = "dashboard" | "subscriptions" | "calendar" | "simulator";
export const VIEWS: readonly View[] = ["dashboard", "subscriptions", "calendar", "simulator"];

interface Props {
  view: View; onView: (v: View) => void; base: Currency; onBase: (c: Currency) => void; onNotifications: () => void;
  email: string | null; onSignOut: () => void; onPalette?: () => void; onSettings?: () => void;
}

/** Line icons for the navigation (shown above the label in the mobile tab bar). */
const NAV_ICON: Record<View, JSX.Element> = {
  dashboard: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  subscriptions: <><path d="M8 6h13" /><path d="M8 12h13" /><path d="M8 18h13" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></>,
  calendar: <><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>,
  simulator: <><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" /></>,
};

export function Header({ view, onView, base, onBase, onNotifications, email, onSignOut, onPalette, onSettings }: Props) {
  // iOS-style large title: once the page has scrolled past its heading, the page name appears small in
  // the top bar. Decorative (aria-hidden); the page's own h1 stays where it is.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 72);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const { t } = useI18n();
  const { theme, toggle, glass, toggleGlass } = useTheme();
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform ?? "");
  return (
    <header className="topbar">
      <div className="wrap">
        <div className="brand"><span className="logo" aria-hidden="true"><Logo /></span><span className="brand-name">{t("app.name")}</span>
          {/* Rendered only after scrolling, so the page name is never duplicated in the normal view. */}
          {scrolled && <span className="topbar-title" aria-hidden="true" key={view}>{t(`nav.${view}`)}</span>}</div>
        <nav className="nav" aria-label={t("nav.label")}>
          {VIEWS.map((v) => (
            <button type="button" key={v} aria-current={view === v ? "page" : undefined} onClick={() => onView(v)} data-label={t(`nav.${v}`)}>
              <svg className="nav-ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{NAV_ICON[v]}</svg>
              <span className="nav-txt">{t(`nav.${v}`)}</span>
            </button>
          ))}
        </nav>
        <div className="controls">
          {onPalette && (
            <button type="button" className="palette-btn" onClick={onPalette} aria-label={`${t("palette.open")}, ${isMac ? "⌘K" : "Ctrl K"}`} aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <span className="palette-hint" aria-hidden="true">{t("palette.hint")}</span>
              <kbd aria-hidden="true">{isMac ? "⌘K" : "Ctrl K"}</kbd>
            </button>
          )}
          <button type="button" className="icon-btn" onClick={toggle} aria-label={t(theme === "dark" ? "theme.toLight" : "theme.toDark")} title={t(theme === "dark" ? "theme.toLight" : "theme.toDark")}>
            {theme === "dark" ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
            )}
          </button>
          {/* Item 18: glass on/off; on phones the same switch is in the command palette. */}
          <button type="button" className="icon-btn glass-btn" onClick={toggleGlass} aria-pressed={glass === "glass"} aria-label={t("glass.label")} title={t(glass === "glass" ? "glass.toSolid" : "glass.toGlass")}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <rect x="3" y="3" width="18" height="18" rx="5" />{glass === "glass" ? <path d="M7 15 15 7M11 17l6-6" /> : <path d="M3 12h18" />}
            </svg>
          </button>
          <button type="button" className="icon-btn" onClick={onNotifications} aria-label={t("notify.open")} title={t("notify.open")}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
          </button>
          {/* Settings panel; the controls around it stay and show the same state. On phones it sits at the
              right of the logo row. */}
          {onSettings && (
            <button type="button" className="icon-btn settings-btn" onClick={onSettings} aria-label={t("settings.open")} title={t("settings.open")}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                <path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.6a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.6a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" />
              </svg>
            </button>
          )}
          <LangSwitch />
          <label className="field-inline">
            <span>{t("currency.base")}</span>
            <select className="select" value={base} title={t("currency.base")} onChange={(e) => onBase(e.target.value as Currency)}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <span className="me" aria-hidden="true" title={email ?? t("auth.testUser")}>{(email ?? "U").slice(0, 1).toLocaleUpperCase()}</span>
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
