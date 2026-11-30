/** Today's calendar day in the user's own time zone, as YYYY-MM-DD. */
export function todayKey(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** Whole days from day `a` to day `b` (both YYYY-MM-DD); negative if b is earlier. */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** "2026-12" -> localized "December 2026" / "Aralık 2026". */
export const monthLabel = (month: string, locale: string, style: "long" | "short" = "long") =>
  new Intl.DateTimeFormat(locale, { month: style, year: style === "long" ? "numeric" : undefined, timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));

/** YYYY-MM-DD -> localized medium date, shown as the UTC calendar day. */
export const dayLabel = (day: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

/** Monday-first weekday names for the calendar header. */
export function weekdayNames(locale: string): string[] {
  const f = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  // 2026-11-30 is a Monday
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(Date.UTC(2026, 10, 30 + i))));
}
