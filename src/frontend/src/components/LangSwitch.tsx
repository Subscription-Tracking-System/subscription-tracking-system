import { useRef } from "react";
import type { Locale } from "../api/types";
import { useI18n } from "../i18n";
import { useThumb } from "../lib/useThumb";

const OPTIONS: readonly { locale: Locale; label: string; lang: string }[] = [
  { locale: "tr-TR", label: "TR", lang: "tr" },
  { locale: "en-US", label: "EN", lang: "en" },
];

/**
 * TR/EN switch (US-01). Used in the header and inside the subscription form, because the page
 * behind an open dialog is inert (#54) and switching the language must not lose form input (#53).
 */
export function LangSwitch({ compact = false }: { compact?: boolean }) {
  const { t, locale, setLocale } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const thumb = useThumb(ref, locale);
  return (
    <div className={`seg seg-slide${compact ? " seg-compact" : ""}${thumb ? " has-thumb" : ""}`} role="group" aria-label={t("lang.label")} ref={ref}>
      {thumb && <span className="seg-thumb" style={thumb} aria-hidden="true" />}
      {OPTIONS.map((o) => (
        <button key={o.locale} type="button" lang={o.lang} aria-pressed={locale === o.locale} onClick={() => setLocale(o.locale)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
