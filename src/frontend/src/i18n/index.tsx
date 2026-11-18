import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Locale } from "../api/types";
import en from "./en.json";
import tr from "./tr.json";

export type MessageKey = keyof typeof en;
const tables: Record<Locale, Record<string, string>> = { "en-US": en, "tr-TR": tr };
const STORAGE_KEY = "sts.lang"; // US-01: selected language is saved in browser local storage

function readSaved(): Locale {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === "tr-TR" || v === "en-US") return v;
  } catch { /* storage unavailable */ }
  return "en-US"; // default matches the API default
}

interface I18n {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
}
const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readSaved);
  useEffect(() => { document.documentElement.lang = locale === "tr-TR" ? "tr" : "en"; }, [locale]);
  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l); // re-renders every consumer: no page reload
    try { localStorage.setItem(STORAGE_KEY, l); } catch { /* ignore */ }
  }, []);
  const t = useCallback<I18n["t"]>((key, vars = {}) => {
    let s = tables[locale][key] ?? en[key] ?? key;
    for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  }, [locale]);
  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside <I18nProvider>");
  return v;
}
