import type { BillingCycle, Category, Currency } from "../api/types";

/**
 * Popular services for one-click adding (feature 8). Picking one fills in the name, category, currency
 * and billing cycle; the user only enters the price and the date. No prices are stored here because
 * they change often, and no brand logos are used.
 */
export interface CatalogService {
  name: string;
  category: Category;
  currency: Currency;
  cycle: BillingCycle;
}

export const CATALOG: readonly CatalogService[] = [
  { name: "Netflix", category: "VIDEO", currency: "TRY", cycle: "MONTHLY" },
  { name: "YouTube Premium", category: "VIDEO", currency: "TRY", cycle: "MONTHLY" },
  { name: "Disney+", category: "VIDEO", currency: "TRY", cycle: "MONTHLY" },
  { name: "Amazon Prime", category: "VIDEO", currency: "TRY", cycle: "MONTHLY" },
  { name: "BluTV", category: "VIDEO", currency: "TRY", cycle: "MONTHLY" },
  { name: "Exxen", category: "VIDEO", currency: "TRY", cycle: "MONTHLY" },
  { name: "Gain", category: "VIDEO", currency: "TRY", cycle: "MONTHLY" },
  { name: "TOD", category: "VIDEO", currency: "TRY", cycle: "MONTHLY" },
  { name: "Spotify", category: "MUSIC", currency: "TRY", cycle: "MONTHLY" },
  { name: "Apple Music", category: "MUSIC", currency: "TRY", cycle: "MONTHLY" },
  { name: "YouTube Music", category: "MUSIC", currency: "TRY", cycle: "MONTHLY" },
  { name: "Deezer", category: "MUSIC", currency: "TRY", cycle: "MONTHLY" },
  { name: "Xbox Game Pass", category: "GAMING", currency: "TRY", cycle: "MONTHLY" },
  { name: "PlayStation Plus", category: "GAMING", currency: "TRY", cycle: "MONTHLY" },
  { name: "ChatGPT Plus", category: "SOFTWARE", currency: "USD", cycle: "MONTHLY" },
  { name: "Microsoft 365", category: "SOFTWARE", currency: "TRY", cycle: "YEARLY" },
  { name: "Adobe Creative Cloud", category: "SOFTWARE", currency: "TRY", cycle: "MONTHLY" },
  { name: "Canva Pro", category: "SOFTWARE", currency: "TRY", cycle: "YEARLY" },
  { name: "GitHub Copilot", category: "SOFTWARE", currency: "USD", cycle: "MONTHLY" },
  { name: "iCloud+", category: "CLOUD", currency: "TRY", cycle: "MONTHLY" },
  { name: "Google One", category: "CLOUD", currency: "TRY", cycle: "MONTHLY" },
  { name: "Dropbox", category: "CLOUD", currency: "USD", cycle: "YEARLY" },
  { name: "Storytel", category: "NEWS", currency: "TRY", cycle: "MONTHLY" },
  { name: "Medium", category: "NEWS", currency: "USD", cycle: "MONTHLY" },
  { name: "Duolingo Super", category: "EDUCATION", currency: "TRY", cycle: "YEARLY" },
  { name: "Coursera Plus", category: "EDUCATION", currency: "USD", cycle: "YEARLY" },
  { name: "LinkedIn Premium", category: "EDUCATION", currency: "TRY", cycle: "MONTHLY" },
  { name: "Strava", category: "FITNESS", currency: "TRY", cycle: "YEARLY" },
];

/** Case- and accent-insensitive search on the service name. */
export function searchCatalog(query: string, locale: string): CatalogService[] {
  const fold = (s: string) => s.toLocaleLowerCase(locale).normalize("NFD").replace(/\p{Diacritic}/gu, "");
  const q = fold(query.trim());
  return q ? CATALOG.filter((s) => fold(s.name).includes(q)) : [...CATALOG];
}

/** Up to two letters for the service badge, e.g. "YouTube Premium" -> "YP". */
export const initials = (name: string) =>
  name.split(/[\s+]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toLocaleUpperCase()).join("") || "?";
