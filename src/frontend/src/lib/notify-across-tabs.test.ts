// @vitest-environment jsdom
// #160 (Pelin, P2): two tabs of the same browser evaluated the same reminder at the same time and both
// submitted it to the service worker. A tab is modelled as its own copy of the module (own page-local
// state); the tabs share what a browser shares: localStorage, the Web Locks API and the service worker.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Module = typeof import("./browserNotify");
const item = { key: "P|SUB-1|2026-12-14", name: "Netflix", date: "2026-12-14", trial: false, amount: 500 };
const TODAY = "2026-12-13";
const run = (tab: Module) => tab.notify([item], "Payment reminder", () => "Netflix tomorrow", TODAY);

/** Android Chrome: the page constructor is refused, so delivery goes through the service worker. */
class RefusedNotification {
  static readonly permission: NotificationPermission = "granted";
  static readonly requestPermission = vi.fn(async () => "granted" as NotificationPermission);
  constructor() { throw new TypeError("Illegal constructor"); }
}

/** A minimal Web Locks API: one holder per name; with `ifAvailable` a taken lock gives `null`. */
function installLocks() {
  const held = new Set<string>();
  const locks = {
    request: vi.fn(async (name: string, _options: { ifAvailable: boolean }, callback: (lock: unknown) => Promise<boolean>) => {
      if (held.has(name)) return callback(null);
      held.add(name);
      try { return await callback({ name }); } finally { held.delete(name); }
    }),
  };
  Object.defineProperty(navigator, "locks", { configurable: true, value: locks });
  return locks;
}

function installWorker(show: () => Promise<void>) {
  const reg = { showNotification: vi.fn(show) };
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { getRegistration: vi.fn(async () => reg), ready: Promise.resolve(reg) },
  });
  return reg;
}

async function twoTabs(): Promise<[Module, Module]> {
  vi.resetModules();
  const a = await import("./browserNotify");
  vi.resetModules();
  const b = await import("./browserNotify");
  return [a, b];
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("sts.notify.browser", "1");
  vi.stubGlobal("Notification", RefusedNotification);
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "locks");
  Reflect.deleteProperty(navigator, "serviceWorker");
});

describe("#160: one reminder, two tabs", () => {
  it("is submitted once when both tabs evaluate it at the same time", async () => {
    installLocks();
    const releases: (() => void)[] = [];
    const reg = installWorker(() => new Promise<void>((resolve) => { releases.push(resolve); })); // tab A's delivery is still pending
    const [tabA, tabB] = await twoTabs();

    const first = run(tabA);
    await vi.waitFor(() => expect(reg.showNotification).toHaveBeenCalledTimes(1));
    const second = run(tabB); // tab B evaluates the same reminder while tab A's delivery is pending
    await new Promise((r) => setTimeout(r, 30));
    releases.splice(0).forEach((r) => r());
    await new Promise((r) => setTimeout(r, 0));
    releases.splice(0).forEach((r) => r());

    expect(await Promise.all([first, second])).toEqual([1, 0]);
    expect(reg.showNotification).toHaveBeenCalledTimes(1);
    expect(await run(tabB)).toBe(0); // a later run in tab B sees it as delivered
    expect(reg.showNotification).toHaveBeenCalledTimes(1);
  });

  it("stays retryable in the other tab when the delivering tab fails", async () => {
    installLocks();
    let fail = true;
    const reg = installWorker(async () => { if (fail) throw new Error("worker failed"); });
    const [tabA, tabB] = await twoTabs();

    expect(await run(tabA)).toBe(0);
    fail = false;
    expect(await run(tabB)).toBe(1);
    expect(reg.showNotification).toHaveBeenCalledTimes(2);
    expect(JSON.parse(localStorage.getItem("sts.notify.shown") ?? "{}")).toEqual({ [`${item.key}|${TODAY}`]: TODAY });
  });

  it("still delivers when the lock manager itself fails", async () => {
    Object.defineProperty(navigator, "locks", { configurable: true, value: { request: vi.fn(async () => { throw new DOMException("denied", "SecurityError"); }) } });
    const reg = installWorker(async () => {});
    const [tab] = await twoTabs();
    expect(await run(tab)).toBe(1);
    expect(reg.showNotification).toHaveBeenCalledTimes(1);
  });

  it("works as before without the Web Locks API (one tab, once per day)", async () => {
    const reg = installWorker(async () => {});
    const [tab] = await twoTabs();
    expect(await run(tab)).toBe(1);
    expect(await run(tab)).toBe(0);
    expect(reg.showNotification).toHaveBeenCalledTimes(1);
  });
});
