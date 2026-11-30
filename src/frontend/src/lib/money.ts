import type { Currency, Locale } from "../api/types";

/** Reference formatter from docs/sprint-1/integration-handoff.md. Never prepend symbols by hand. */
export function formatMoney(amount: number, locale: Locale, currency: Currency): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "symbol",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Dates are stored as UTC timestamps; show the UTC calendar day so the date never shifts per time zone. */
export const formatDate = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(iso));

/** <input type="date"> value (YYYY-MM-DD) -> API date-time (explicit UTC offset). */
export const toRenewalDate = (day: string) => `${day}T00:00:00Z`;

/**
 * Price typed by the user -> number for the API (`price: number, minimum 0`).
 * Accepts "9.99" and the Turkish decimal comma "9,99". Rejects empty input, negatives, thousands
 * separators, exponents and anything else ambiguous, so the API never receives a surprising value.
 */
export function parsePrice(input: string): number | null {
  const s = input.trim();
  if (!/^\d+(?:[.,]\d+)?$/.test(s)) return null;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}
