import type { Subscription } from "../types.js";

/** First day of the month of `d` (UTC) as [year, monthIndex]. */
export const monthOf = (d: Date): [number, number] => [d.getUTCFullYear(), d.getUTCMonth()];
export const monthKey = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, "0")}`;
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

/**
 * Payment days of a subscription inside one calendar month (feature: payment calendar, 12-month
 * forecast). Payments happen on renewalDate and then every month (MONTHLY) or every 12 months (YEARLY)
 * after it, never before it. A renewal day that does not exist in a month (e.g. the 31st) falls on
 * that month's last day. Payments before trialEndsAt are free and therefore skipped.
 * Returns YYYY-MM-DD strings (UTC).
 */
export function paymentDaysInMonth(sub: Pick<Subscription, "renewalDate" | "billingCycle" | "trialEndsAt">, year: number, month: number): string[] {
  const anchor = new Date(sub.renewalDate);
  const step = sub.billingCycle === "YEARLY" ? 12 : 1;
  const diff = year * 12 + month - (anchor.getUTCFullYear() * 12 + anchor.getUTCMonth());
  if (diff < 0 || diff % step !== 0) return [];
  const day = Math.min(anchor.getUTCDate(), daysIn(year, month));
  const at = Date.UTC(year, month, day, anchor.getUTCHours(), anchor.getUTCMinutes(), anchor.getUTCSeconds(), anchor.getUTCMilliseconds());
  if (sub.trialEndsAt !== undefined && at < Date.parse(sub.trialEndsAt)) return [];
  return [`${monthKey(year, month)}-${String(day).padStart(2, "0")}`];
}

/** The `count` calendar months starting with the month of `from`. */
export function monthsFrom(from: Date, count: number): [number, number][] {
  const [y, m] = monthOf(from);
  return Array.from({ length: count }, (_, i) => [y + Math.floor((m + i) / 12), (m + i) % 12] as [number, number]);
}
