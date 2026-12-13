import { useId, useRef } from "react";
import { CURRENCIES, type Currency, type Locale } from "../api/types";
import { useI18n, type MessageKey } from "../i18n";
import { useTheme, type GlassChoice, type ThemeChoice } from "../lib/theme";
import { useDialog } from "./useDialog";

interface Props {
  base: Currency;
  onBase: (c: Currency) => void;
  onShortcuts: () => void;
  onTour: () => void;
  onClose: () => void;
}

/**
 * Settings in one glass panel: theme, surfaces, language, base currency and help. Each choice is
 * applied at once and stored where it already was (sts.theme, sts.glass, sts.lang, sts.base); the
 * top-bar controls stay and show the same state. Nothing here talks to the API.
 */
export function SettingsDialog({ base, onBase, onShortcuts, onTour, onClose }: Props) {
  const { t, locale, setLocale } = useI18n();
  const { choice, setChoice, glassChoice, setGlassChoice } = useTheme();
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  const id = useId();

  function group<T extends string>(name: string, legend: MessageKey, value: T, options: readonly { value: T; label: string; lang?: string }[], set: (v: T) => void, hint?: MessageKey) {
    const hintId = hint ? `${id}-${name}-hint` : undefined;
    return (
      <fieldset className="set-group" aria-describedby={hintId}>
        <legend>{t(legend)}</legend>
        <div className="set-seg">
          {options.map((o) => (
            <label key={o.value} className="set-opt" lang={o.lang}>
              <input type="radio" name={`${id}-${name}`} value={o.value} checked={value === o.value} onChange={() => set(o.value)} />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
        {hint && <p className="help" id={hintId}>{t(hint)}</p>}
      </fieldset>
    );
  }

  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal settings" role="dialog" aria-modal="true" aria-labelledby="set-title" ref={ref} data-testid="settings">
        <h2 id="set-title">{t("settings.title")}</h2>
        <section aria-labelledby={`${id}-ap`}>
          <h3 className="set-sub" id={`${id}-ap`}>{t("settings.appearance")}</h3>
          {group<ThemeChoice>("theme", "settings.theme", choice, [
            { value: "system", label: t("settings.themeSystem") },
            { value: "light", label: t("settings.themeLight") },
            { value: "dark", label: t("settings.themeDark") },
          ], setChoice)}
          {group<GlassChoice>("glass", "settings.surfaces", glassChoice, [
            { value: "auto", label: t("settings.glassAuto") },
            { value: "glass", label: t("settings.glassGlass") },
            { value: "solid", label: t("settings.glassSolid") },
          ], setGlassChoice, "settings.glassHint")}
        </section>
        <section aria-labelledby={`${id}-rg`}>
          <h3 className="set-sub" id={`${id}-rg`}>{t("settings.region")}</h3>
          {group<Locale>("lang", "lang.label", locale, [
            { value: "tr-TR", label: "Türkçe", lang: "tr" },
            { value: "en-US", label: "English", lang: "en" },
          ], setLocale)}
          {group<Currency>("base", "currency.base", base, CURRENCIES.map((c) => ({ value: c, label: c })), onBase)}
        </section>
        <section aria-labelledby={`${id}-hp`}>
          <h3 className="set-sub" id={`${id}-hp`}>{t("settings.help")}</h3>
          <div className="set-links">
            <button type="button" className="btn ghost" onClick={onShortcuts}>{t("shortcuts.open")}</button>
            <button type="button" className="btn ghost" onClick={onTour}>{t("palette.tour")}</button>
          </div>
        </section>
        <div className="modal-actions">
          <button type="button" className="btn primary" onClick={onClose} autoFocus>{t("settings.done")}</button>
        </div>
      </div>
    </div>
  );
}
