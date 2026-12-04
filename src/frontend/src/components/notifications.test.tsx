// @vitest-environment jsdom
// #69: reminder settings dialog (e-mail) and browser notifications on this device.
import { signIn } from "../lib/session";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
    expect(notify([{ key: "k", name: "x", date: "2026-12-01", trial: false, amount: 1 }], "t", () => "b")).toBe(0);
    expect(await setBrowserEnabled(false)).toBe(false);
    FakeNotification.permission = "granted";
    await setBrowserEnabled(true);
    localStorage.setItem("sts.notify.shown", JSON.stringify({ "old|2026-11-01": "2026-11-01" }));
    expect(notify([{ key: "k", name: "x", date: "2026-12-01", trial: false, amount: 1 }], "t", () => "b", "2026-11-30")).toBe(1);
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
