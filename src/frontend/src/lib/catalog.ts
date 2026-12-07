import type { BillingCycle, Category, Currency } from "../api/types";

/**
 * Popular services for one-click adding (feature 8, SRS v0.6 US-14). Each service has a name, display
 * colour, category, currency and billing cycle. Picking one fills in the name, category, currency and
 * billing cycle; the user enters the price and the renewal date. No prices are stored here because they
 * change often, and no brand logos are used (the badge shows the initials on the display colour).
 */
export interface CatalogService {
  name: string;
  category: Category;
  currency: Currency;
  cycle: BillingCycle;
  /** Display colour of the badge, #RRGGBB. The text colour is chosen by badgeText() for contrast. */
  color: string;
}

export const CATALOG: readonly CatalogService[] = [
  { name: "Netflix", category: "VIDEO", currency: "TRY", cycle: "MONTHLY", color: "#E50914" },
  { name: "YouTube Premium", category: "VIDEO", currency: "TRY", cycle: "MONTHLY", color: "#D9002B" },
  { name: "Disney+", category: "VIDEO", currency: "TRY", cycle: "MONTHLY", color: "#113CCF" },
  { name: "Amazon Prime", category: "VIDEO", currency: "TRY", cycle: "MONTHLY", color: "#00A8E1" },
  { name: "BluTV", category: "VIDEO", currency: "TRY", cycle: "MONTHLY", color: "#0058D6" },
  { name: "Exxen", category: "VIDEO", currency: "TRY", cycle: "MONTHLY", color: "#FFC400" },
  { name: "Gain", category: "VIDEO", currency: "TRY", cycle: "MONTHLY", color: "#FF5A1F" },
  { name: "TOD", category: "VIDEO", currency: "TRY", cycle: "MONTHLY", color: "#6C2BD9" },
  { name: "Spotify", category: "MUSIC", currency: "TRY", cycle: "MONTHLY", color: "#1DB954" },
  { name: "Apple Music", category: "MUSIC", currency: "TRY", cycle: "MONTHLY", color: "#D91A30" },
  { name: "YouTube Music", category: "MUSIC", currency: "TRY", cycle: "MONTHLY", color: "#D40000" },
  { name: "Deezer", category: "MUSIC", currency: "TRY", cycle: "MONTHLY", color: "#A238FF" },
  { name: "Xbox Game Pass", category: "GAMING", currency: "TRY", cycle: "MONTHLY", color: "#107C10" },
  { name: "PlayStation Plus", category: "GAMING", currency: "TRY", cycle: "MONTHLY", color: "#0070D1" },
  { name: "ChatGPT Plus", category: "SOFTWARE", currency: "USD", cycle: "MONTHLY", color: "#10A37F" },
  { name: "Microsoft 365", category: "SOFTWARE", currency: "TRY", cycle: "YEARLY", color: "#D83B01" },
  { name: "Adobe Creative Cloud", category: "SOFTWARE", currency: "TRY", cycle: "MONTHLY", color: "#DA1F26" },
  { name: "Canva Pro", category: "SOFTWARE", currency: "TRY", cycle: "YEARLY", color: "#00C4CC" },
  { name: "GitHub Copilot", category: "SOFTWARE", currency: "USD", cycle: "MONTHLY", color: "#24292F" },
  { name: "iCloud+", category: "CLOUD", currency: "TRY", cycle: "MONTHLY", color: "#3693F3" },
  { name: "Google One", category: "CLOUD", currency: "TRY", cycle: "MONTHLY", color: "#4285F4" },
  { name: "Dropbox", category: "CLOUD", currency: "USD", cycle: "YEARLY", color: "#0061FF" },
  { name: "Storytel", category: "NEWS", currency: "TRY", cycle: "MONTHLY", color: "#FF5C28" },
  { name: "Medium", category: "NEWS", currency: "USD", cycle: "MONTHLY", color: "#121212" },
  { name: "Duolingo Super", category: "EDUCATION", currency: "TRY", cycle: "YEARLY", color: "#58CC02" },
  { name: "Coursera Plus", category: "EDUCATION", currency: "USD", cycle: "YEARLY", color: "#0056D2" },
  { name: "LinkedIn Premium", category: "EDUCATION", currency: "TRY", cycle: "MONTHLY", color: "#0A66C2" },
  { name: "Strava", category: "FITNESS", currency: "TRY", cycle: "YEARLY", color: "#FC4C02" },
];

/** Case- and accent-insensitive search on the service name. */
export function searchCatalog(query: string, locale: string): CatalogService[] {
  const fold = (s: string) => s.toLocaleLowerCase(locale).normalize("NFD").replace(/\p{Diacritic}/gu, "");
  const q = fold(query.trim());
  return q ? CATALOG.filter((s) => fold(s.name).includes(q)) : [...CATALOG];
}

/** The name without a trailing note in brackets: "Netflix (family)" -> "Netflix". */
export const baseName = (name: string) => name.replace(/\s*\([^()]*\)\s*$/, "").trim() || name.trim();

/** Up to two letters for the service badge, e.g. "YouTube Premium" -> "YP", "Netflix (sample)" -> "N". */
export const initials = (name: string) =>
  baseName(name).split(/[\s+]+/).map((w) => w.match(/[\p{L}\p{N}]/u)?.[0]).filter((c): c is string => !!c)
    .slice(0, 2).map((c) => c.toLocaleUpperCase()).join("") || "?";

/** Relative luminance (WCAG 2.2) of a #RRGGBB colour. */
export function luminance(hex: string): number {
  const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
}

/** Contrast ratio (WCAG 2.2) between two #RRGGBB colours. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** White or near-black badge text, whichever contrasts more with the display colour. */
export const badgeText = (color: string) => (contrast(color, "#FFFFFF") >= contrast(color, "#111827") ? "#FFFFFF" : "#111827");
