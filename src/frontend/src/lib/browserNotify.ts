import type { Forecast, ReminderDay, Subscription } from "../api/types";
import { daysBetween, todayKey } from "./dates";

/**
 * Browser notifications (#69, "push" part): while the app is open, the browser shows a system
 * notification for each payment or trial end that is exactly 1, 3 or 7 days away (as chosen in the
 * reminder settings), once per item and day. The choice is per device, so it lives in localStorage.
 */
const ENABLED = "sts.notify.browser";
const SHOWN = "sts.notify.shown";

export const browserSupported = () => typeof window !== "undefined" && "Notification" in window;
export const browserPermission = (): NotificationPermission | "unsupported" => (browserSupported() ? Notification.permission : "unsupported");

export function browserEnabled(): boolean {
  try { return localStorage.getItem(ENABLED) === "1" && browserPermission() === "granted"; } catch { return false; }
}

/** Asks for permission if needed; resolves to whether notifications are now on. */
export async function setBrowserEnabled(on: boolean): Promise<boolean> {
  try { localStorage.setItem(ENABLED, on ? "1" : "0"); } catch { /* ignore */ }
  if (!on || !browserSupported()) return false;
  const p = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
  return p === "granted";
}

export interface DueItem { key: string; name: string; date: string; trial: boolean; amount: number }

/** Items exactly `daysBefore` days away from today. */
export function dueItems(forecast: Forecast, subs: Subscription[], daysBefore: readonly ReminderDay[], today = todayKey()): DueItem[] {
  const due = (day: string) => (daysBefore as readonly number[]).includes(daysBetween(today, day));
  return [
    ...forecast.months.flatMap((m) => m.payments).filter((p) => due(p.date))
      .map((p) => ({ key: `P|${p.subscriptionId}|${p.date}`, name: p.name, date: p.date, trial: false, amount: p.amount })),
    ...subs.filter((s) => s.status === "ACTIVE" && s.trialEndsAt && due(s.trialEndsAt.slice(0, 10)))
      .map((s) => ({ key: `T|${s.id}|${s.trialEndsAt!.slice(0, 10)}`, name: s.name, date: s.trialEndsAt!.slice(0, 10), trial: true, amount: 0 })),
  ];
}

/** Shows the items not shown before today; returns how many were shown. */
export function notify(items: DueItem[], title: string, body: (i: DueItem) => string, today = todayKey()): number {
  if (!browserEnabled()) return 0;
  let shown: Record<string, string> = {};
  try { shown = JSON.parse(localStorage.getItem(SHOWN) ?? "{}") as Record<string, string>; } catch { /* ignore */ }
  // keep the memory small: forget entries older than 10 days
  for (const [k, d] of Object.entries(shown)) if (daysBetween(d, today) > 10) delete shown[k];
  let n = 0;
  for (const i of items) {
    const k = `${i.key}|${today}`;
    if (shown[k]) continue;
    new Notification(title, { body: body(i), tag: k });
    shown[k] = today;
    n += 1;
  }
  try { localStorage.setItem(SHOWN, JSON.stringify(shown)); } catch { /* ignore */ }
  return n;
}
