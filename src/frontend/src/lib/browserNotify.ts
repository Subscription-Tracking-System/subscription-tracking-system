import type { Forecast, ReminderDay, Subscription } from "../api/types";
import { daysBetween, todayKey } from "./dates";
import { clearSharedMark, pruneSharedMarks, setSharedMark, sharedMark } from "./sharedMarks";

/**
 * Browser notifications (#69, "push" part): while the app is open, the browser shows a system
 * notification for each payment or trial end that is exactly 1, 3 or 7 days away (as chosen in the
 * reminder settings), once per item and day. The choice is per device, so it lives in localStorage.
 *
 * Desktop browsers show it with `new Notification()`, as before. Android Chrome refuses that from a page
 * ("Illegal constructor"), so nothing appeared on phones; there the notification now goes through the
 * service worker (`/sw.js`) instead.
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

const SW_WAIT_MS = 3000;

/** Registers `/sw.js` once (production build only; the Vite dev server reloads too often for it). */
export function registerNotificationWorker(): void {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator) || !import.meta.env.PROD) return;
  navigator.serviceWorker.register("/sw.js").catch(() => { /* notifications fall back to new Notification() */ });
}

/** The active service worker registration, if this page has one within a few seconds. */
async function workerRegistration(): Promise<ServiceWorkerRegistration | undefined> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return undefined;
  try {
    if (!(await navigator.serviceWorker.getRegistration())) return undefined;
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<undefined>((r) => setTimeout(() => r(undefined), SW_WAIT_MS)),
    ]);
  } catch { return undefined; }
}

/**
 * Shows one system notification; resolves to whether the browser accepted it. `onLateError` runs if the
 * page notification reports an error after it was created (for example, blocked by the system).
 */
export async function showNotification(title: string, options: NotificationOptions, onLateError?: () => void): Promise<boolean> {
  try {
    const n = new Notification(title, options);
    if (onLateError) n.addEventListener?.("error", onLateError, { once: true });
    return true;
  } catch { /* Android Chrome: use the service worker */ }
  const reg = await workerRegistration();
  if (!reg) return false;
  try { await reg.showNotification(title, options); return true; } catch { return false; }
}

/** `dismissed` (#156): the prompt was closed without a choice; permission is still "default", so it can be asked again. */
export type TestResult = "sent" | "blocked" | "dismissed" | "unsupported" | "failed";

/** "Send a test notification": asks for permission if needed and shows one notification now. */
export async function sendTestNotification(title: string, body: string, onLateError?: () => void): Promise<TestResult> {
  if (!browserSupported()) return "unsupported";
  const p = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
  if (p === "default") return "dismissed"; // #156: not a block; only "denied" is
  if (p !== "granted") return "blocked";
  // #155: the browser can report an error after the notification was created; `onLateError` lets the
  // dialog replace its success message then.
  return (await showNotification(title, { body, tag: "sts-test" }, onLateError)) ? "sent" : "failed";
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

/** Delivery keys being shown right now, so two runs at the same time never show one item twice. */
const pending = new Set<string>();

/** The delivered items (key → day), without entries older than 10 days. */
function readShown(today: string): Record<string, string> {
  let shown: Record<string, string> = {};
  try { shown = JSON.parse(localStorage.getItem(SHOWN) ?? "{}") as Record<string, string>; } catch { /* ignore */ }
  for (const [k, d] of Object.entries(shown)) if (daysBetween(d, today) > 10) delete shown[k];
  return shown;
}

/** Changes the stored map; reads it again first, so parallel deliveries do not overwrite each other. */
function updateShown(today: string, change: (shown: Record<string, string>) => void) {
  const shown = readShown(today);
  change(shown);
  try { localStorage.setItem(SHOWN, JSON.stringify(shown)); } catch { /* ignore */ }
}

/**
 * Shows the due items not delivered yet today; resolves to how many were delivered.
 * Only a delivery the browser accepted is remembered (#154): if it is refused, or the service worker
 * fails later, the item is not marked and the next run on the same day tries it again. An accepted
 * item is not shown again that day. A notification that reports an error after it was accepted is
 * forgotten too, so it is retried.
 */
export async function notify(items: DueItem[], title: string, body: (i: DueItem) => string, today = todayKey()): Promise<number> {
  if (!browserEnabled()) return 0;
  const shown = readShown(today);
  updateShown(today, () => { /* store the map without old entries */ });
  void pruneSharedMarks((d) => daysBetween(d, today) <= 10);
  const due = items.map((i) => ({ i, k: `${i.key}|${today}` })).filter(({ k }) => !shown[k] && !pending.has(k));
  for (const { k } of due) pending.add(k);
  let n = 0;
  // Started in order, so on desktop the notifications appear in the order of the items.
  await Promise.all(due.map(async ({ i, k }) => {
    let ok = false;
    try {
      ok = await acrossTabs(k, () => deliverOnce(k, today, title, { body: body(i), tag: k }));
    } catch { ok = false; } finally { pending.delete(k); }
    if (ok) n += 1;
  }));
  return n;
}

/**
 * Shows one due item unless another tab delivered it already (#160); marks it while still holding the lock.
 * The shared record (IndexedDB) decides: this tab's copy of localStorage can still miss a mark another tab
 * wrote a moment ago (account switch, #160 retest). The localStorage map is kept as well, as before.
 */
async function deliverOnce(k: string, today: string, title: string, options: NotificationOptions): Promise<boolean> {
  if (readShown(today)[k]) return false;
  const mark = await sharedMark(k);
  if (mark) { updateShown(today, (m) => { m[k] = mark; }); return false; } // another tab delivered it
  const accepted = await showNotification(title, options, () => forget(k, today));
  if (accepted) {
    updateShown(today, (m) => { m[k] = today; });
    await setSharedMark(k, today); // committed before the lock is released, so the next tab sees it
  }
  return accepted;
}

/** A notification that failed after it was accepted is forgotten, so it is retried. */
function forget(k: string, today: string) {
  updateShown(today, (m) => { delete m[k]; });
  void clearSharedMark(k);
}

interface TabLocks {
  request(name: string, options: { ifAvailable: boolean }, callback: (lock: unknown) => Promise<boolean>): Promise<boolean>;
}

/**
 * #160: `pending` only covers this page, so two tabs of one browser could both show the same reminder.
 * With the Web Locks API (Chrome, Edge, Firefox, Safari) one tab at a time delivers an item; a tab that
 * finds it locked skips it. If the delivering tab fails, the item stays unmarked and the next run, in
 * any tab, tries it again. Without the API the page-local rule above still applies.
 */
async function acrossTabs(key: string, deliver: () => Promise<boolean>): Promise<boolean> {
  const locks = typeof navigator === "undefined" ? undefined : (navigator as Navigator & { locks?: TabLocks }).locks;
  if (!locks) return deliver();
  let started = false;
  try {
    return await locks.request(`sts-notify:${key}`, { ifAvailable: true }, async (lock) => {
      if (!lock) return false; // another tab is delivering it right now
      started = true;
      return deliver();
    });
  } catch {
    // The lock manager failed (not the delivery): deliver as before, but never twice from this tab.
    return started ? false : deliver();
  }
}
