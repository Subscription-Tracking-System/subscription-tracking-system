// @vitest-environment jsdom
// #69: reminder settings dialog (e-mail) and browser notifications on this device.
import { signIn } from "../lib/session";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import type { Forecast, NotificationSettings, Subscription } from "../api/types";
import { I18nProvider } from "../i18n";
import { browserEnabled, dueItems, notify, setBrowserEnabled } from "../lib/browserNotify";

const norm = (s: string | null | undefined) => (s ?? "").replace(/[  ]/g, " ");
let settings: NotificationSettings;
let transport: "smtp" | "log";
let calls: { url: string; method: string; body?: unknown }[];
const shown: { title: string; body?: string }[] = [];

class FakeNotification {
  static permission: NotificationPermission = "default";
  static requestPermission = vi.fn(async () => { FakeNotification.permission = "granted"; return "granted" as NotificationPermission; });
  constructor(title: string, opts?: NotificationOptions) { shown.push({ title, body: opts?.body }); }
}

const subs: Subscription[] = [
  { id: "SUB-1", name: "Spotify", price: 60, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z", status: "ACTIVE", category: "MUSIC" },
  { id: "SUB-2", name: "Disney+", price: 135, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-20T00:00:00Z", status: "ACTIVE", category: "VIDEO", trialEndsAt: "2026-12-07T00:00:00Z" },
  { id: "SUB-3", name: "Paused", price: 10, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-03T00:00:00Z", status: "PAUSED", category: "OTHER", trialEndsAt: "2026-12-01T00:00:00Z" },
];
const forecast: Forecast = {
  baseCurrency: "TRY", total: 195,
  months: [
    { month: "2026-11", total: 0, payments: [] },
    { month: "2026-12", total: 195, payments: [
      { subscriptionId: "SUB-1", name: "Spotify", category: "MUSIC", date: "2026-12-01", price: 60, currency: "TRY", amount: 60 },
      { subscriptionId: "SUB-2", name: "Disney+", category: "VIDEO", date: "2026-12-20", price: 135, currency: "TRY", amount: 135 },
    ] },
  ],
};

function fakeFetch(url: string, init: RequestInit = {}) {
  const method = init.method ?? "GET";
  const body = init.body ? JSON.parse(init.body as string) : undefined;
  calls.push({ url, method, body });
  const json = (status: number, b?: unknown) => Promise.resolve(new Response(b === undefined ? null : JSON.stringify(b), { status }));
  if (url.startsWith("/dashboard/summary")) return json(200, { totalMonthlyExpense: 195, baseCurrency: "TRY", activeSubscriptionsCount: 2, totalYearlyExpense: 2340, byCategory: [] });
  if (url.startsWith("/dashboard/forecast")) return json(200, forecast);
  if (url.startsWith("/dashboard/insights")) return json(200, []);
  if (url === "/subscriptions") return json(200, subs);
  if (url === "/notifications/settings" && method === "GET") return json(200, settings);
  if (url === "/notifications/settings" && method === "PUT") { settings = { ...body, locale: "en-US" }; return json(200, settings); }
  if (url === "/notifications/test") {
    return settings.email ? json(202, { to: settings.email, transport })
      : json(400, { type: "about:blank", title: "Bad Request", status: 400, code: "INVALID_INPUT", detail: "Enter a valid e-mail address for e-mail reminders." });
  }
  return json(404, { type: "about:blank", title: "Not Found", status: 404 });
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 10, 30, 12, 0, 0));
  settings = { email: null, emailEnabled: false, daysBefore: [1, 3, 7], locale: "en-US" };
  transport = "smtp";
  calls = [];
  shown.length = 0;
  FakeNotification.permission = "default";
  localStorage.clear();
  signIn({ token: "test-token-user-1", email: null });
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
  vi.stubGlobal("Notification", FakeNotification);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

const renderApp = async () => {
  render(<I18nProvider><App /></I18nProvider>);
  await screen.findByTestId("total");
};
const openDialog = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
  const dialog = await screen.findByRole("dialog", { name: "Reminders" });
  await waitFor(() => expect(dialog.getAttribute("aria-busy")).toBe("false"));
  return dialog;
};

describe("reminder settings dialog (#69)", () => {
  it("FE-NOT-02: turns off e-mail and device notifications and retains the saved preferences", async () => {
    // Arrange
    settings = { email: "alerts@example.com", emailEnabled: true, daysBefore: [3], locale: "en-US" };
    FakeNotification.permission = "granted";
    await setBrowserEnabled(true);
    await renderApp();
    const dialog = within(await openDialog());
    const emailToggle = dialog.getByLabelText<HTMLInputElement>("Remind me by e-mail");
    const browserToggle = dialog.getByLabelText<HTMLInputElement>("Show browser notifications on this device");
    expect(emailToggle.checked).toBe(true);
    expect(browserToggle.checked).toBe(true);

    // Act
    fireEvent.click(emailToggle);
    fireEvent.click(browserToggle);
    fireEvent.click(dialog.getByRole("button", { name: "Save" }));
    await screen.findByText("Reminder settings saved.");

    // Assert
    expect(calls.find((call) => call.url === "/notifications/settings" && call.method === "PUT")?.body)
      .toEqual({ email: "alerts@example.com", emailEnabled: false, daysBefore: [3] });
    expect(browserEnabled()).toBe(false);
    const reopened = within(await openDialog());
    expect(reopened.getByLabelText<HTMLInputElement>("Remind me by e-mail").checked).toBe(false);
    expect(reopened.getByLabelText<HTMLInputElement>("Show browser notifications on this device").checked).toBe(false);
    expect(reopened.getByLabelText<HTMLInputElement>("3 days before").checked).toBe(true);
  });

  it("FE-NOT-03: shows the load error and reloads settings when reopened", async () => {
    // Arrange
    settings = { email: "alerts@example.com", emailEnabled: true, daysBefore: [7], locale: "en-US" };
    await renderApp();
    const requestsBeforeOpen = calls.filter((call) => call.url === "/notifications/settings").length;
    expect(requestsBeforeOpen).toBe(1);
    const request = vi.mocked(fetch).mockImplementationOnce((url) => {
      expect(url).toBe("/notifications/settings");
      return Promise.reject(new TypeError("offline"));
    });

    // Act and assert: opening the dialog fails to load the settings.
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    const failed = within(await screen.findByRole("dialog", { name: "Reminders" }));
    expect((await failed.findByRole("alert")).textContent).toBe("Could not reach the server. Check your connection and try again.");
    expect(failed.getByRole<HTMLButtonElement>("button", { name: "Save" }).disabled).toBe(true);

    // Act: close and reopen the dialog.
    fireEvent.click(failed.getByRole("button", { name: "Cancel" }));
    const recovered = within(await openDialog());

    // Assert
    expect(request.mock.calls.filter(([url]) => url === "/notifications/settings")).toHaveLength(3);
    expect(recovered.queryByRole("alert")).toBeNull();
    expect(recovered.getByLabelText<HTMLInputElement>("E-mail address").value).toBe("alerts@example.com");
    expect(recovered.getByRole<HTMLButtonElement>("button", { name: "Save" }).disabled).toBe(false);
  });

  it("saves e-mail reminders with the chosen days", async () => {
    await renderApp();
    await openDialog();
    fireEvent.click(screen.getByLabelText("Remind me by e-mail"));
    fireEvent.change(screen.getByLabelText("E-mail address"), { target: { value: " furkan@example.com " } });
    fireEvent.click(screen.getByLabelText("3 days before"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Reminder settings saved.");
    expect(calls.find((c) => c.method === "PUT")!.body).toEqual({ email: "furkan@example.com", emailEnabled: true, daysBefore: [1, 7] });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("checks the address and the days before saving", async () => {
    await renderApp();
    await openDialog();
    fireEvent.click(screen.getByLabelText("Remind me by e-mail"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Enter a valid e-mail address.");
    fireEvent.change(screen.getByLabelText("E-mail address"), { target: { value: "a@example.com" } });
    for (const d of ["1 day before", "3 days before", "7 days before"]) fireEvent.click(screen.getByLabelText(d));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Choose at least one day.");
    expect(calls.some((c) => c.method === "PUT")).toBe(false);
  });

  it("sends a test e-mail and says where it went", async () => {
    await renderApp();
    await openDialog();
    fireEvent.click(screen.getByRole("button", { name: "Send a test e-mail" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Save an e-mail address first.");
    cleanup();
    settings = { email: "a@example.com", emailEnabled: true, daysBefore: [1], locale: "en-US" };
    await renderApp();
    const dialog = await openDialog();
    expect((screen.getByLabelText("E-mail address") as HTMLInputElement).value).toBe("a@example.com");
    expect((screen.getByLabelText("3 days before") as HTMLInputElement).checked).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Send a test e-mail" }));
    expect((await screen.findByText(/Test e-mail sent/)).textContent).toBe("Test e-mail sent to a@example.com.");
    transport = "log";
    fireEvent.click(screen.getByRole("button", { name: "Send a test e-mail" }));
    expect((await screen.findByText(/no mail server/)).textContent).toContain("(a@example.com)");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(dialog.isConnected).toBe(false);
  });

  it("shows the server's message when saving fails", async () => {
    await renderApp();
    await openDialog();
    (fetch as unknown as ReturnType<typeof vi.fn>).mockImplementationOnce(() => Promise.resolve(new Response(JSON.stringify({ type: "about:blank", title: "Bad Request", status: 400, code: "INVALID_INPUT", detail: "daysBefore is invalid." }), { status: 400 })));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect((await screen.findByRole("alert")).textContent).toBe("daysBefore is invalid.");
  });

  it("clears aria-busy and keeps Save disabled when the settings fail to load (#95)", async () => {
    await renderApp();
    (fetch as unknown as ReturnType<typeof vi.fn>).mockImplementationOnce(() => Promise.reject(new TypeError("Failed to fetch")));
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    const dialog = await screen.findByRole("dialog", { name: "Reminders" });
    expect(norm((await screen.findByRole("alert")).textContent)).toBe("Could not reach the server. Check your connection and try again.");
    await waitFor(() => expect(dialog.getAttribute("aria-busy")).toBe("false"));
    expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByText("Loading settings…")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await openDialog();
  });

  it("is in Turkish when the app is", async () => {
    localStorage.setItem("sts.lang", "tr-TR");
    render(<I18nProvider><App /></I18nProvider>);
    await screen.findByTestId("total");
    fireEvent.click(screen.getByRole("button", { name: "Bildirimler" }));
    expect(await screen.findByRole("dialog", { name: "Hatırlatmalar" })).not.toBeNull();
    expect(screen.getByLabelText("E-postayla hatırlat")).not.toBeNull();
  });
});

describe("browser notifications (#69)", () => {
  it("FE-NOT-01 (US-09): shows a payment three days away and skips unselected reminder days", async () => {
    // Arrange
    settings = { ...settings, daysBefore: [3] };
    FakeNotification.permission = "granted";
    await setBrowserEnabled(true);
    const hosting: Subscription = { ...subs[2]!, name: "QA Hosting", status: "ACTIVE", trialEndsAt: undefined };
    const december = forecast.months[1]!;
    const updatedForecast = {
      ...forecast, total: 205, months: [forecast.months[0]!, {
        ...december, total: 205, payments: [...december.payments, {
          subscriptionId: hosting.id, name: hosting.name, category: hosting.category, date: "2026-12-03",
          price: hosting.price, currency: hosting.currency, amount: hosting.price,
        }],
      }],
    };
    vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => {
      if (url === "/subscriptions") return Promise.resolve(Response.json([subs[0], subs[1], hosting]));
      if (url.startsWith("/dashboard/forecast")) return Promise.resolve(Response.json(updatedForecast));
      return fakeFetch(url, init);
    }));

    // Act
    await renderApp();

    // Assert: the one-day payment and seven-day trial are both omitted.
    await waitFor(() => expect(shown.map((notification) => norm(notification.body)))
      .toEqual(["QA Hosting: TRY 10.00 on Dec 3, 2026"]));
  });

  it("asks for permission when switched on and then notifies once a day per item", async () => {
    await renderApp();
    await openDialog();
    fireEvent.click(screen.getByLabelText("Show browser notifications on this device"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Reminder settings saved.");
    expect(FakeNotification.requestPermission).toHaveBeenCalled();
    expect(browserEnabled()).toBe(true);
    cleanup();
    await renderApp();
    await waitFor(() => expect(shown.length).toBe(2));
    expect(shown.map((s) => norm(s.body))).toEqual(["Spotify: TRY 60.00 on Dec 1, 2026", "Disney+: free trial ends on Dec 7, 2026"]);
    cleanup();
    await renderApp(); // same day: nothing new
    await new Promise((r) => setTimeout(r, 20));
    expect(shown.length).toBe(2);
  });

  it("picks only active items exactly 1, 3 or 7 days away", () => {
    expect(dueItems(forecast, subs, [1, 3, 7], "2026-11-30").map((i) => i.key)).toEqual(["P|SUB-1|2026-12-01", "T|SUB-2|2026-12-07"]);
    expect(dueItems(forecast, subs, [3], "2026-11-30")).toEqual([]);
  });

  it("stays off without permission and forgets old entries", async () => {
    FakeNotification.permission = "denied";
    expect(await setBrowserEnabled(true)).toBe(false);
    expect(await notify([{ key: "k", name: "x", date: "2026-12-01", trial: false, amount: 1 }], "t", () => "b")).toBe(0);
    expect(await setBrowserEnabled(false)).toBe(false);
    FakeNotification.permission = "granted";
    await setBrowserEnabled(true);
    localStorage.setItem("sts.notify.shown", JSON.stringify({ "old|2026-11-01": "2026-11-01" }));
    expect(await notify([{ key: "k", name: "x", date: "2026-12-01", trial: false, amount: 1 }], "t", () => "b", "2026-11-30")).toBe(1);
    expect(Object.keys(JSON.parse(localStorage.getItem("sts.notify.shown")!))).toEqual(["k|2026-11-30"]);
  });

  it("explains when the browser blocks or lacks notifications", async () => {
    FakeNotification.permission = "denied";
    await renderApp();
    await openDialog();
    expect(screen.getByText(/blocked in this browser/)).not.toBeNull();
    expect((screen.getByLabelText("Show browser notifications on this device") as HTMLInputElement).disabled).toBe(true);
    cleanup();
    vi.stubGlobal("Notification", undefined);
    delete (window as { Notification?: unknown }).Notification;
    await renderApp();
    await openDialog();
    expect(screen.getByText("This browser does not support notifications.")).not.toBeNull();
  });
});

// Phones: Android Chrome throws "Illegal constructor" for new Notification() and needs the service worker.
describe("browser notifications through the service worker (MVP validation: no notification on the phone)", () => {
  const swShown: { title: string; body?: string }[] = [];
  const installWorker = () => {
    const reg = { showNotification: vi.fn(async (title: string, o?: NotificationOptions) => { swShown.push({ title, body: o?.body }); }) };
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: { getRegistration: vi.fn(async () => reg), ready: Promise.resolve(reg), register: vi.fn(async () => reg) },
    });
    return reg;
  };
  class AndroidNotification extends FakeNotification {
    constructor() { super("never"); shown.pop(); throw new TypeError("Failed to construct 'Notification': Illegal constructor."); }
  }
  beforeEach(() => { swShown.length = 0; });
  afterEach(() => { Reflect.deleteProperty(navigator, "serviceWorker"); });

  it("shows due reminders with the service worker, as Android Chrome requires", async () => {
    installWorker();
    vi.stubGlobal("Notification", AndroidNotification);
    AndroidNotification.permission = "granted";
    await setBrowserEnabled(true);
    await renderApp();
    await waitFor(() => expect(swShown.map((s) => norm(s.body))).toEqual(["Spotify: TRY 60.00 on Dec 1, 2026", "Disney+: free trial ends on Dec 7, 2026"]));
    expect(shown).toEqual([]);
  });

  it("desktop: keeps using new Notification() even with a service worker", async () => {
    const reg = installWorker();
    FakeNotification.permission = "granted";
    await setBrowserEnabled(true);
    expect(await notify([{ key: "k", name: "x", date: "2026-12-01", trial: false, amount: 1 }], "t", () => "b", "2026-11-30")).toBe(1);
    expect(shown).toEqual([{ title: "t", body: "b" }]);
    expect(reg.showNotification).not.toHaveBeenCalled();
  });

  it("works with new Notification() when no service worker is registered (desktop development)", async () => {
    FakeNotification.permission = "granted";
    await setBrowserEnabled(true);
    expect(await notify([{ key: "k", name: "x", date: "2026-12-01", trial: false, amount: 1 }], "t", () => "b", "2026-11-30")).toBe(1);
    await waitFor(() => expect(shown).toEqual([{ title: "t", body: "b" }]));
  });

  it("'Send a test notification' asks for permission and shows one notification now (phone: via the worker)", async () => {
    const reg = installWorker();
    vi.stubGlobal("Notification", AndroidNotification);
    AndroidNotification.permission = "default";
    await renderApp();
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Send a test notification" }));
    expect(await within(dialog).findByRole("status")).toHaveProperty("textContent", expect.stringContaining("A test notification was sent to this device."));
    expect(FakeNotification.requestPermission).toHaveBeenCalled();
    expect(reg.showNotification).toHaveBeenCalledWith("Subscription Tracking System", expect.objectContaining({ body: "Test notification: reminders will look like this.", tag: "sts-test" }));
  });

  it("says so when the browser cannot show it, and hides the button when notifications are blocked", async () => {
    vi.stubGlobal("Notification", AndroidNotification);
    AndroidNotification.permission = "granted";
    await renderApp();
    let dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Send a test notification" }));
    expect((await within(dialog).findByRole("alert")).textContent).toContain("This browser did not show the notification.");
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    AndroidNotification.permission = "denied";
    dialog = await openDialog();
    expect(within(dialog).queryByRole("button", { name: "Send a test notification" })).toBeNull();
    expect(within(dialog).getByText("Notifications are blocked in this browser. Allow them in the site settings.", { exact: false })).toBeTruthy();
  });
});

// #154 (Pelin, P1): a failed delivery was stored as shown, so the reminder never came that day.
describe("only delivered notifications are remembered (#154)", () => {
  const item = { key: "P|SUB-1|2026-12-14", name: "Netflix", date: "2026-12-14", trial: false, amount: 500 };
  const marks = () => Object.keys(JSON.parse(localStorage.getItem("sts.notify.shown") ?? "{}"));
  /** Phone-like browser: the page constructor is refused, the worker decides delivery. */
  const phone = (show: (title: string, o?: NotificationOptions) => Promise<void>) => {
    class Refused extends FakeNotification { constructor() { super("x"); shown.pop(); throw new TypeError("Illegal constructor"); } }
    vi.stubGlobal("Notification", Refused);
    Refused.permission = "granted";
    const reg = { showNotification: vi.fn(show) };
    Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { getRegistration: vi.fn(async () => reg), ready: Promise.resolve(reg) } });
    return reg;
  };
  beforeEach(async () => { FakeNotification.permission = "granted"; await setBrowserEnabled(true); });
  afterEach(() => { Reflect.deleteProperty(navigator, "serviceWorker"); });

  it("rejected delivery → not marked; the next run on the same day delivers it (recovery)", async () => {
    let fail = true;
    const reg = phone(async () => { if (fail) throw new Error("worker failed"); });
    expect(await notify([item], "t", () => "b", "2026-12-13")).toBe(0);
    expect(marks()).toEqual([]);
    fail = false; // delivery works again, same day (e.g. after a reload)
    expect(await notify([item], "t", () => "b", "2026-12-13")).toBe(1);
    expect(reg.showNotification).toHaveBeenCalledTimes(2);
    expect(marks()).toEqual(["P|SUB-1|2026-12-14|2026-12-13"]);
  });

  it("same-day dedup: after a successful delivery the same reminder is not shown again that day", async () => {
    const reg = phone(async () => {});
    expect(await notify([item], "t", () => "b", "2026-12-13")).toBe(1);
    expect(await notify([item], "t", () => "b", "2026-12-13")).toBe(0);
    // two runs at the same moment (e.g. a refresh while delivering) still show it only once
    const [a, b] = await Promise.all([notify([item], "t", () => "b", "2026-12-14"), notify([item], "t", () => "b", "2026-12-14")]);
    expect(a + b).toBe(1);
    expect(reg.showNotification).toHaveBeenCalledTimes(2);
    // desktop page API: the same rule
    Reflect.deleteProperty(navigator, "serviceWorker");
    vi.stubGlobal("Notification", FakeNotification);
    localStorage.removeItem("sts.notify.shown");
    expect(await notify([item], "t", () => "b", "2026-12-13")).toBe(1);
    expect(await notify([item], "t", () => "b", "2026-12-13")).toBe(0);
    expect(shown).toEqual([{ title: "t", body: "b" }]);
  });

  it("delayed async error: a worker that fails later, and a page notification that errors after it was shown, are retried", async () => {
    // worker rejects only after a delay
    const reg = phone(() => new Promise((_, reject) => setTimeout(() => reject(new Error("late failure")), 30)));
    expect(await notify([item], "t", () => "b", "2026-12-13")).toBe(0);
    expect(marks()).toEqual([]);
    reg.showNotification.mockImplementation(async () => {});
    expect(await notify([item], "t", () => "b", "2026-12-13")).toBe(1);
    expect(marks()).toEqual(["P|SUB-1|2026-12-14|2026-12-13"]);
    // desktop: accepted, then the system reports an error → forgotten, retried next run
    Reflect.deleteProperty(navigator, "serviceWorker");
    localStorage.removeItem("sts.notify.shown");
    const created: EventTarget[] = [];
    class Late extends EventTarget {
      static permission: NotificationPermission = "granted";
      static requestPermission = FakeNotification.requestPermission;
      constructor() { super(); created.push(this); }
    }
    vi.stubGlobal("Notification", Late);
    expect(await notify([item], "t", () => "b", "2026-12-13")).toBe(1);
    expect(marks()).toEqual(["P|SUB-1|2026-12-14|2026-12-13"]);
    created[0]!.dispatchEvent(new Event("error"));
    expect(marks()).toEqual([]);
    expect(await notify([item], "t", () => "b", "2026-12-13")).toBe(1);
    expect(created).toHaveLength(2);
  });
});
