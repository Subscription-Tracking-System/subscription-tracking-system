import { createContext, createElement, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

/**
 * Colour theme (UI refresh, item 9). "system" follows prefers-color-scheme; "light" and "dark" are
 * the user's manual choice, kept in localStorage like the language (sts.lang) and the base
 * currency (sts.base). The resolved theme is written to <html data-theme>, which the CSS reads.
 */
export type ThemeChoice = "system" | "light" | "dark";
export type Theme = "light" | "dark";
export const THEME_KEY = "sts.theme";
export const THEME_CHOICES: readonly ThemeChoice[] = ["system", "light", "dark"];

export function readThemeChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === "light" || v === "dark" || v === "system") return v;
  } catch { /* storage unavailable */ }
  return "system";
}

const media = () => (typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null);

export const resolveTheme = (choice: ThemeChoice): Theme => (choice === "system" ? (media()?.matches ? "dark" : "light") : choice);

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

function useThemeState() {
  const [choice, setChoiceState] = useState<ThemeChoice>(readThemeChoice);
  const [theme, setTheme] = useState<Theme>(() => resolveTheme(readThemeChoice()));

  useEffect(() => {
    const update = () => setTheme(resolveTheme(choice));
    update();
    const m = media();
    if (choice !== "system" || !m) return;
    m.addEventListener?.("change", update);
    return () => m.removeEventListener?.("change", update);
  }, [choice]);

  useEffect(() => { applyTheme(theme); }, [theme]);

  const setChoice = useCallback((c: ThemeChoice) => {
    setChoiceState(c);
    try { localStorage.setItem(THEME_KEY, c); } catch { /* ignore */ }
  }, []);
  /** Light ↔ dark from what is on screen now (a manual choice afterwards). */
  const toggle = useCallback(() => setChoice(theme === "dark" ? "light" : "dark"), [theme, setChoice]);
  return { choice, theme, setChoice, toggle };
}

type ThemeApi = ReturnType<typeof useThemeState>;
const ThemeCtx = createContext<ThemeApi | null>(null);

/** One theme state for the whole app (sign-in screen, workspace, command palette). */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return createElement(ThemeCtx.Provider, { value: useThemeState() }, children);
}

export function useTheme(): ThemeApi {
  const v = useContext(ThemeCtx);
  if (!v) throw new Error("useTheme outside ThemeProvider");
  return v;
}
