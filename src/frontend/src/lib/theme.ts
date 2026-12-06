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

/**
 * Glass surfaces (UI refresh, item 18). "auto" follows the system's reduce-transparency / more-contrast
 * setting; "glass" and "solid" are the user's manual choice (sts.glass). Written to <html data-glass>.
 */
export type GlassChoice = "auto" | "glass" | "solid";
export type Glass = "glass" | "solid";
export const GLASS_KEY = "sts.glass";

export function readGlassChoice(): GlassChoice {
  try {
    const v = localStorage.getItem(GLASS_KEY);
    if (v === "glass" || v === "solid" || v === "auto") return v;
  } catch { /* storage unavailable */ }
  return "auto";
}

const glassMedia = () => (typeof window !== "undefined" && typeof window.matchMedia === "function"
  ? window.matchMedia("(prefers-reduced-transparency: reduce), (prefers-contrast: more)") : null);

export const resolveGlass = (choice: GlassChoice): Glass => (choice === "auto" ? (glassMedia()?.matches ? "solid" : "glass") : choice);

export function applyGlass(glass: Glass) {
  document.documentElement.dataset.glass = glass;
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

  const [glassChoice, setGlassChoiceState] = useState<GlassChoice>(readGlassChoice);
  const [glass, setGlass] = useState<Glass>(() => resolveGlass(readGlassChoice()));
  useEffect(() => {
    const update = () => setGlass(resolveGlass(glassChoice));
    update();
    const m = glassMedia();
    if (glassChoice !== "auto" || !m) return;
    m.addEventListener?.("change", update);
    return () => m.removeEventListener?.("change", update);
  }, [glassChoice]);
  useEffect(() => { applyGlass(glass); }, [glass]);
  const setGlassChoice = useCallback((c: GlassChoice) => {
    setGlassChoiceState(c);
    try { localStorage.setItem(GLASS_KEY, c); } catch { /* ignore */ }
  }, []);
  /** Glass ↔ solid from what is on screen now (a manual choice afterwards). */
  const toggleGlass = useCallback(() => setGlassChoice(glass === "glass" ? "solid" : "glass"), [glass, setGlassChoice]);

  return { choice, theme, setChoice, toggle, glassChoice, glass, setGlassChoice, toggleGlass };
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
