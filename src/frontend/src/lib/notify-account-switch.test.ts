// @vitest-environment jsdom
// #160 retest (Pelin, account switch): tab B signed in with another account; the shared session switched tab A to
// that account too, and both tabs showed the new account's reminder (8 of 10 trials on 07e5d12). The Web Lock let
// only one tab deliver at a time, but the tab that took the lock next read its own, older copy of localStorage
// without the mark the first tab had just written. Delivered reminders are now also recorded in IndexedDB
// (`sharedMarks`), which every tab reads in the same state; the localStorage map stays as before.
//
// Tabs are modelled as separate copies of the module. They share the Web Locks API, the service worker and the
// shared record (an in-memory map standing in for IndexedDB). jsdom has one localStorage, so a stale tab is
// modelled by putting back the map as it was before the other tab's write.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const shared = vi.hoisted(() => ({ marks: new Map<string, string>(), available: true }));
vi.mock("./sharedMarks", () => ({
  sharedMark: async (k: string) => (shared.available ? shared.marks.get(k) : null),
  setSharedMark: async (k: string, d: string) => { if (shared.available) shared.marks.set(k, d); },
  clearSharedMark: async (k: string) => { shared.marks.delete(k); },
  pruneSharedMarks: async () => {},
}));

type Module = typeof import("./browserNotify");
const TODAY = "2026-12-18";
const other = { key: "P|SUB-8102|2026-12-19", name: "Plan 0", date: "2026-12-19", trial: false, amount: 10 };
const run = (tab: Module) => tab.notify([other], "Payment reminder", () => "Plan 0 tomorrow", TODAY);
const SHOWN = "sts.notify.shown";

class RefusedNotification {
  static readonly permission: NotificationPermission = "granted";
  static readonly requestPermission = vi.fn(async () => "granted" as NotificationPermission);
  constructor() { throw new TypeError("Illegal constructor"); }
}

function installLocks() {
  const held = new Set<string>();
  Object.defineProperty(navigator, "locks", {
    configurable: true,
    value: {
      request: async (name: string, _o: { ifAvailable: boolean }, cb: (lock: unknown) => Promise<boolean>) => {
        if (held.has(name)) return cb(null);
        held.add(name);
        try { return await cb({ name }); } finally { held.delete(name); }
      },
    },
  });
}

function installWorker(show: () => Promise<void> = async () => {}) {
  const reg = { showNotification: vi.fn(show) };
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { getRegistration: vi.fn(async () => reg), ready: Promise.resolve(reg) },
  });
  return reg;
}

async function tab(): Promise<Module> {
  vi.resetModules();
  return import("./browserNotify");
}

beforeEach(() => {
  shared.marks.clear();
  shared.available = true;
  localStorage.clear();
  localStorage.setItem("sts.notify.browser", "1");
  vi.stubGlobal("Notification", RefusedNotification);
  installLocks();
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "locks");
  Reflect.deleteProperty(navigator, "serviceWorker");
});

describe("#160: account switch, the next tab's localStorage copy is older", () => {
  it("the reminder is shown once when tab B takes the lock with a map that misses tab A's mark", async () => {
    const reg = installWorker();
    const [tabA, tabB] = [await tab(), await tab()];
    const before = localStorage.getItem(SHOWN);

    expect(await run(tabA)).toBe(1);
    expect(JSON.parse(localStorage.getItem(SHOWN)!)).toHaveProperty(`${other.key}|${TODAY}`);
    localStorage.setItem(SHOWN, before ?? "{}"); // tab B has not received tab A's write yet

    expect(await run(tabB)).toBe(0);
    expect(reg.showNotification).toHaveBeenCalledTimes(1);
    // tab B copies the shared mark into its map, so its later runs skip the item without asking again
    expect(JSON.parse(localStorage.getItem(SHOWN)!)).toEqual({ [`${other.key}|${TODAY}`]: TODAY });
  });

  it("the shared mark is written before the lock is released", async () => {
    let releaseA!: () => void;
    const reg = installWorker(() => new Promise<void>((r) => { releaseA = r; }));
    const tabA = await tab();
    const first = run(tabA);
    await vi.waitFor(() => expect(reg.showNotification).toHaveBeenCalledTimes(1));
    expect(shared.marks.size).toBe(0); // not accepted yet: nothing recorded
    releaseA();
    expect(await first).toBe(1);
    expect(shared.marks.get(`${other.key}|${TODAY}`)).toBe(TODAY);
  });

  it("a refused delivery records nothing, so another tab retries it", async () => {
    const reg = installWorker(async () => { throw new Error("refused"); });
    const tabA = await tab();
    expect(await run(tabA)).toBe(0);
    expect(shared.marks.size).toBe(0);
    reg.showNotification.mockImplementation(async () => {});
    expect(await run(await tab())).toBe(1);
    expect(reg.showNotification).toHaveBeenCalledTimes(2);
  });

  it("without IndexedDB the localStorage map still prevents a repeat in the same state", async () => {
    shared.available = false;
    const reg = installWorker();
    const [tabA, tabB] = [await tab(), await tab()];
    expect(await run(tabA)).toBe(1);
    expect(await run(tabB)).toBe(0);
    expect(reg.showNotification).toHaveBeenCalledTimes(1);
  });
});
