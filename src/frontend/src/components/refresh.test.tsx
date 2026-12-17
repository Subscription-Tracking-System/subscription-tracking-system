// @vitest-environment jsdom
// UI refresh (Sprint 3): theme, greeting, "this month" ring, yearly/daily view, renewal strip,
// forecast highlight, savings actions, command palette, detail panel, undo, badges, quick start and
// the yearly summary card. Same fake API as features.test.tsx; every amount shown comes from it.
import { signIn } from "../lib/session";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { onTestFinished } from "vitest";
import { App } from "../App";
import type { Budget, DashboardSummary, Forecast, Insight, Subscription } from "../api/types";
import { QuickStart } from "./QuickStart";
import { I18nProvider } from "../i18n";

const norm = (s: string | null | undefined) => (s ?? "").replace(/[  ]/g, " ");

let subs: Subscription[];
let summary: DashboardSummary;
let forecast: Forecast;
let insights: Insight[];
let budget: Budget | null;
let calls: { url: string; method: string; body?: unknown }[];

function fakeFetch(url: string, init: RequestInit = {}) {
  const method = init.method ?? "GET";
  const body = init.body ? JSON.parse(init.body as string) : undefined;
  calls.push({ url, method, body });
  const json = (status: number, b?: unknown) => Promise.resolve(new Response(b === undefined ? null : JSON.stringify(b), { status }));
  if (url.startsWith("/dashboard/summary")) return json(200, summary);
  if (url.startsWith("/dashboard/forecast")) return json(200, forecast);
  if (url.startsWith("/dashboard/insights")) return json(200, insights);
  if (url === "/notifications/settings" && method === "GET") return json(200, { email: null, emailEnabled: false, daysBefore: [1, 3, 7], locale: "en-US" });
  if (url === "/dashboard/simulation") {
    const saving = (body.excludeIds as string[]).length * 100;
    return json(200, {
      baseCurrency: body.baseCurrency, current: { monthly: 500, yearly: 6000, activeSubscriptionsCount: 2 },
      simulated: { monthly: 500 - saving, yearly: (500 - saving) * 12, activeSubscriptionsCount: 2 - body.excludeIds.length },
      monthlySaving: saving, yearlySaving: saving * 12,
    });
  }
  if (url === "/budget") {
    if (method === "PUT") { budget = body; return json(200, body); }
    if (method === "DELETE") { budget = null; return json(204); }
    return budget ? json(200, budget) : json(404, { type: "about:blank", title: "Not Found", status: 404, code: "BUDGET_NOT_FOUND" });
  }
  if (url === "/subscriptions" && method === "GET") return json(200, subs);
  if (url === "/subscriptions" && method === "POST") return json(201, { ...body, id: "SUB-9", status: "ACTIVE" });
  if (url.startsWith("/subscriptions/") && method === "PATCH") {
    const i = subs.findIndex((x) => url.startsWith(`/subscriptions/${x.id}`));
    if (i >= 0) { subs[i] = { ...subs[i]!, ...(body as object) }; return json(200, subs[i]); }
    return json(200, { ...subs[0], ...body });
  }
  return json(404, { type: "about:blank", title: "Not Found", status: 404, code: "SUBSCRIPTION_NOT_FOUND" });
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 10, 30, 12, 0, 0)); // 30 Nov 2026, local time
  subs = [
    { id: "SUB-1", name: "Spotify", price: 60, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z", status: "ACTIVE", category: "MUSIC" },
    { id: "SUB-2", name: "Apple Music", price: 80, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-03T00:00:00Z", status: "ACTIVE", category: "MUSIC", trialEndsAt: "2026-12-05T00:00:00Z" },
  ];
  summary = {
    totalMonthlyExpense: 500, baseCurrency: "TRY", activeSubscriptionsCount: 2, totalYearlyExpense: 6000,
    byCategory: [{ category: "MUSIC", monthlyTotal: 400, count: 2 }, { category: "VIDEO", monthlyTotal: 100, count: 1 }],
  };
  forecast = {
    baseCurrency: "TRY", total: 1140,
    months: [
      { month: "2026-11", total: 0, payments: [] },
      { month: "2026-12", total: 140, payments: [
        { subscriptionId: "SUB-1", name: "Spotify", category: "MUSIC", date: "2026-12-01", price: 60, currency: "TRY", amount: 60 },
        { subscriptionId: "SUB-2", name: "Apple Music", category: "MUSIC", date: "2026-12-03", price: 80, currency: "TRY", amount: 80 },
      ] },
      { month: "2027-01", total: 1000, payments: [{ subscriptionId: "SUB-1", name: "Spotify", category: "MUSIC", date: "2027-01-01", price: 1000, currency: "TRY", amount: 1000 }] },
    ],
  };
  insights = [
    { type: "SAME_CATEGORY", subscriptionIds: ["SUB-1", "SUB-2"], amount: 960, baseCurrency: "TRY", category: "MUSIC" },
    { type: "PRICE_INCREASE", subscriptionIds: ["SUB-1"], amount: 120, baseCurrency: "TRY", oldPrice: 50, newPrice: 60, currency: "TRY" },
    { type: "TRIAL_ENDING", subscriptionIds: ["SUB-2"], amount: 960, baseCurrency: "TRY", date: "2026-12-05" },
    { type: "HIGH_SHARE", subscriptionIds: ["SUB-2"], amount: 960, baseCurrency: "TRY", sharePercent: 57.1 },
    { type: "BUDGET_EXCEEDED", subscriptionIds: [], amount: 1200, baseCurrency: "TRY" },
  ];
  budget = null;
  calls = [];
  localStorage.clear();
  signIn({ token: "test-token-user-1", email: null });
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

const renderApp = async () => {
  render(<I18nProvider><App /></I18nProvider>);
  await screen.findByTestId("total");
};
const go = (label: string) => fireEvent.click(within(screen.getByRole("navigation")).getByText(label));


const dlg = () => screen.getByRole("dialog");

describe("theme (item 9)", () => {
  it("toggles light and dark, remembers the choice and follows the system setting by default", async () => {
    const listeners: (() => void)[] = [];
    let dark = true;
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("dark") && dark, media: q, addEventListener: (_: string, f: () => void) => listeners.push(f), removeEventListener: () => undefined }));
    await renderApp();
    expect(document.documentElement.dataset.theme).toBe("dark"); // system = dark
    dark = false; listeners.forEach((f) => f());
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe("light"));
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("sts.theme")).toBe("dark");
    fireEvent.click(screen.getByRole("button", { name: "Switch to light theme" }));
    expect(localStorage.getItem("sts.theme")).toBe("light");
  });
});

describe("dashboard refresh (items 1, 2, 4, 7)", () => {
  it("greets by first name and shows the yearly and daily view of the API total", async () => {
    signIn({ token: "t", email: "furkan.ugurlu@example.com" });
    await renderApp();
    expect(screen.getByTestId("greeting").textContent).toBe("Good afternoon, Furkan");
    expect(norm(screen.getByTestId("yearly").textContent)).toBe("TRY 6,000.00 per year");
    expect(norm(screen.getByTestId("daily").textContent)).toBe("≈ TRY 16.44 per day");
  });

  it("greets without a name for the test tokens", async () => {
    vi.setSystemTime(new Date(2026, 10, 30, 21, 0, 0));
    await renderApp();
    expect(screen.getByTestId("greeting").textContent).toBe("Good evening");
  });

  it("counts this month's payments behind us, shows the API month total and the next payment", async () => {
    forecast.months[0] = { month: "2026-11", total: 175, payments: [
      { subscriptionId: "SUB-1", name: "Spotify", category: "MUSIC", date: "2026-11-10", price: 60, currency: "TRY", amount: 60 },
      { subscriptionId: "SUB-2", name: "Apple Music", category: "MUSIC", date: "2026-11-30", price: 80, currency: "TRY", amount: 80 },
    ] };
    await renderApp();
    const card = within(screen.getByTestId("month-card"));
    expect(card.getByRole("img", { name: "1 of 2 payments this month are behind you" })).toBeTruthy();
    expect(norm(screen.getByTestId("month-total").textContent)).toBe("TRY 175.00"); // from the API, not added up
    expect(norm(screen.getByTestId("month-next").textContent)).toBe("Next:Apple Music · TRY 80.00 · Today");
  });

  it("shows 30 days with heat and calls out a yearly renewal", async () => {
    subs[1] = { ...subs[1]!, billingCycle: "YEARLY" };
    await renderApp();
    const strip = screen.getByTestId("renewal-strip");
    const days = within(strip).getAllByRole("listitem");
    expect(days).toHaveLength(30);
    expect(days[0]!.className).toContain("today");
    const dec1 = days.find((d) => d.dataset.day === "2026-12-01")!;
    expect(dec1.className).toContain("heat-1");
    expect(norm(within(dec1).getByText(/Dec 1, 2026/).textContent)).toBe("Dec 1, 2026: Spotify TRY 60.00");
    const dec3 = days.find((d) => d.dataset.day === "2026-12-03")!;
    expect(dec3.className).toContain("yearly");
    expect(norm(screen.getByTestId("yearly-callout").textContent)).toBe("Yearly renewal: Apple Music renews in 3 days for TRY 80.00.");
  });

  it("highlights the current month and labels the most expensive one", async () => {
    await renderApp();
    const cols = document.querySelectorAll(".bar-col");
    expect(cols[0]!.className).toContain("now");
    expect(cols[2]!.className).toContain("peak");
    expect(norm(cols[2]!.querySelector(".bar-tip")!.textContent)).toBe("TRY 1,000.00");
  });

  it("opens the simulator from a savings suggestion with that subscription switched off", async () => {
    await renderApp();
    // the budget alert has no simulator action
    expect(within(screen.getByTestId("insight-BUDGET_EXCEEDED").closest("li")!).queryByRole("button")).toBeNull();
    const item = screen.getByTestId("insight-HIGH_SHARE").closest("li")!;
    fireEvent.click(within(item).getByRole("button", { name: "Try in simulator" }));
    await waitFor(() => expect((screen.getByRole("switch", { name: "Apple Music" }) as HTMLInputElement).checked).toBe(true));
    expect((screen.getByRole("switch", { name: "Spotify" }) as HTMLInputElement).checked).toBe(false);
    await waitFor(() => expect(calls.some((c) => c.url === "/dashboard/simulation" && (c.body as { excludeIds: string[] }).excludeIds.join() === "SUB-2")).toBe(true));
  });
});

describe("command palette (item 3)", () => {
  it("opens with Ctrl+K, filters, moves with the arrows and runs with Enter", async () => {
    await renderApp();
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    const box = screen.getByRole("combobox", { name: "Command palette" });
    fireEvent.change(box, { target: { value: "calen" } });
    const options = screen.getAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual(["Calendar"]);
    expect(options[0]!.getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(box, { key: "Enter" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(within(screen.getByRole("navigation")).getByRole("button", { name: "Calendar" }).getAttribute("aria-current")).toBe("page");
  });

  it("finds a subscription and opens its details; Escape closes", async () => {
    await renderApp();
    // WCAG 2.5.3 label in name: the visible shortcut is part of the name.
    fireEvent.click(screen.getByRole("button", { name: "Open command palette, Ctrl K" }));
    const box = screen.getByRole("combobox");
    fireEvent.change(box, { target: { value: "spot" } });
    fireEvent.keyDown(box, { key: "ArrowDown" });
    fireEvent.keyDown(box, { key: "ArrowUp" });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(within(dlg()).getByRole("heading", { name: "Spotify" })).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("switches the language and the currency", async () => {
    await renderApp();
    fireEvent.keyDown(document, { key: "k", metaKey: true });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "USD" } });
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });
    await waitFor(() => expect(calls.some((c) => c.url.includes("baseCurrency=USD"))).toBe(true));
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "türkçe" } });
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });
    await waitFor(() => expect(within(screen.getByRole("navigation")).getByRole("button", { name: "Panel" })).toBeTruthy());
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(screen.getByRole("combobox", { name: "Komut paleti" })).toBeTruthy();
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "zzz" } });
    expect(screen.getByText("Eşleşme yok.")).toBeTruthy();
  });
});

describe("detail panel, undo and badges (items 5, 6, 8)", () => {
  it("shows the API yearly cost, the next payments and the reminder days", async () => {
    await renderApp();
    go("Subscriptions");
    fireEvent.click(within(screen.getByTestId("sub-SUB-1")).getByRole("link", { name: "Spotify" }));
    const panel = within(dlg());
    await waitFor(() => expect(norm(panel.getByTestId("detail-yearly").textContent)).toBe("TRY 1,200.00"));
    expect(calls.some((c) => c.url === "/dashboard/simulation" && (c.body as { excludeIds: string[] }).excludeIds.join() === "SUB-1")).toBe(true);
    expect(panel.getAllByRole("listitem").map((li) => norm(li.textContent))).toEqual(["Dec 1, 2026TRY 60.00", "Jan 1, 2027TRY 1,000.00"]);
    expect(panel.getByText("1, 3, 7 days before each payment (change in Notifications).")).toBeTruthy();
    fireEvent.click(panel.getByRole("button", { name: "Pause" }));
    await waitFor(() => expect(calls.some((c) => c.method === "PATCH" && (c.body as { status: string }).status === "PAUSED")).toBe(true));
  });

  it("offers Undo after a status change and patches the previous status back", async () => {
    await renderApp();
    go("Subscriptions");
    fireEvent.click(within(screen.getByTestId("sub-SUB-1")).getByRole("button", { name: "Pause" }));
    const toast = (await screen.findByText("Status changed to Paused.")).closest<HTMLElement>(".toast")!;
    // The status region holds the message only; Undo sits beside it in the same toast.
    expect(within(toast).queryByRole("button")).toBeNull();
    fireEvent.click(within(toast.parentElement!).getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(calls.filter((c) => c.method === "PATCH").map((c) => (c.body as { status: string }).status)).toEqual(["PAUSED", "ACTIVE"]));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Undo" })).toBeNull()); // the undo itself cannot be undone again
  });

  it("gives catalog services their display colour and others their category colour", async () => {
    subs.push({ id: "SUB-3", name: "Local Gym", price: 500, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-09T00:00:00Z", status: "ACTIVE", category: "FITNESS" });
    await renderApp();
    go("Subscriptions");
    const badge = (id: string) => screen.getByTestId(id).querySelector<HTMLElement>(".avatar")!;
    expect(badge("sub-SUB-1").style.background).toBe("rgb(29, 185, 84)"); // Spotify #1DB954
    expect(badge("sub-SUB-1").textContent).toBe("S");
    expect(badge("sub-SUB-3").style.background).toBe("rgb(194, 65, 12)"); // FITNESS
    expect(badge("sub-SUB-3").getAttribute("aria-hidden")).toBe("true");
  });
});

describe("quick start (item 11)", () => {
  it("retries only the unsaved service after a partial quick-start failure", async () => {
    const onCreate = vi.fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("Temporary network error"))
      .mockResolvedValueOnce(undefined);
    const onDone = vi.fn();
    render(
      <I18nProvider>
        <QuickStart onClose={vi.fn()} onCreate={onCreate} onDone={onDone} />
      </I18nProvider>,
    );

    const dialog = within(dlg());
    fireEvent.click(dialog.getByRole("button", { name: "Netflix" }));
    fireEvent.click(dialog.getByRole("button", { name: "Spotify" }));
    fireEvent.click(dialog.getByRole("button", { name: "Continue (2 selected)" }));
    for (const price of dialog.getAllByLabelText("Price")) {
      fireEvent.change(price, { target: { value: "25" } });
    }
    for (const date of dialog.getAllByLabelText("Next renewal date")) {
      fireEvent.change(date, { target: { value: "2026-12-15" } });
    }

    fireEvent.click(dialog.getByRole("button", { name: "Save 2 subscriptions" }));
    const retry = await dialog.findByRole("button", { name: "Save 1 subscription" }); // singular since #187
    expect(onDone).not.toHaveBeenCalled();
    expect(dialog.getAllByLabelText("Price")[0]).toHaveProperty("disabled", true);
    expect(dialog.getAllByLabelText("Price")[1]).toHaveProperty("value", "25");

    fireEvent.click(retry);
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce());
    expect(onCreate.mock.calls.map(([row]) => row.name)).toEqual(["Netflix", "Spotify", "Spotify"]);
  });

  it("adds several popular services with the price and date the user enters (US-14)", async () => {
    subs = [];
    render(<I18nProvider><App /></I18nProvider>);
    fireEvent.click(await screen.findByRole("button", { name: "Quick start with popular services" }));
    fireEvent.click(within(dlg()).getByRole("button", { name: "Netflix" }));
    fireEvent.click(within(dlg()).getByRole("button", { name: "Spotify" }));
    fireEvent.click(within(dlg()).getByRole("button", { name: "Continue (2 selected)" }));
    fireEvent.click(within(dlg()).getByRole("button", { name: "Save 2 subscriptions" }));
    expect(within(dlg()).getByText("Enter a valid price and a renewal date for every service.")).toBeTruthy();
    expect(calls.some((c) => c.method === "POST")).toBe(false); // nothing is saved without price and date
    const prices = within(dlg()).getAllByLabelText("Price");
    const dates = within(dlg()).getAllByLabelText("Next renewal date");
    fireEvent.change(prices[0]!, { target: { value: "229,99" } }); fireEvent.change(dates[0]!, { target: { value: "2026-12-10" } });
    fireEvent.change(prices[1]!, { target: { value: "59.99" } }); fireEvent.change(dates[1]!, { target: { value: "2026-12-15" } });
    fireEvent.click(within(dlg()).getByRole("button", { name: "Save 2 subscriptions" }));
    await waitFor(() => expect(screen.getByText("2 subscriptions added.")).toBeTruthy());
    expect(calls.filter((c) => c.method === "POST").map((c) => c.body)).toEqual([
      { name: "Netflix", price: 229.99, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-10T00:00:00Z", category: "VIDEO" },
      { name: "Spotify", price: 59.99, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-15T00:00:00Z", category: "MUSIC" },
    ]);
  });

  it("is in Turkish when the app is", async () => {
    subs = [];
    localStorage.setItem("sts.lang", "tr-TR");
    render(<I18nProvider><App /></I18nProvider>);
    fireEvent.click(await screen.findByRole("button", { name: "Popüler servislerle hızlı başla" }));
    expect(within(dlg()).getByRole("heading", { name: "Hangi servislere ödeme yapıyorsun?" })).toBeTruthy();
  });
});

describe("yearly summary card (item 12)", () => {
  it("shows API values, picks the biggest category and payment, and survives a browser without canvas", async () => {
    await renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Your 2026 summary" }));
    const card = within(screen.getByTestId("wrapped"));
    expect(norm(card.getByRole("heading").textContent)).toBe("TRY 6,000.00");
    const rows = card.getAllByRole("definition").map((d) => norm(d.textContent));
    expect(rows).toEqual(["TRY 500.00", "2", "Music · 80%", "Spotify · TRY 1,000.00", "3"]);
    fireEvent.click(within(dlg()).getByRole("button", { name: "Download as PNG" })); // jsdom has no canvas: no crash
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("wrapped")).toBeNull();
  });

  it("is in Turkish when the app is", async () => {
    localStorage.setItem("sts.lang", "tr-TR");
    await renderApp();
    fireEvent.click(screen.getByRole("button", { name: "2026 özetin" }));
    expect(within(screen.getByTestId("wrapped")).getByText("2026 yılında aboneliklerin")).toBeTruthy();
    expect(within(screen.getByTestId("wrapped")).getByText("Müzik · %80")).toBeTruthy();
  });
});

describe("motion and detail extras (items 19–25)", () => {
  it("switches the hero between the monthly and the yearly total, both from the API", async () => {
    await renderApp();
    const group = screen.getByRole("group", { name: "Show the total" });
    const month = within(group).getByRole("button", { name: "Monthly" });
    const year = within(group).getByRole("button", { name: "Yearly" });
    expect(month.getAttribute("aria-pressed")).toBe("true");
    expect(norm(screen.getByTestId("total").textContent)).toBe("TRY 500.00");
    fireEvent.click(year);
    expect(year.getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByTestId("total")).toBeNull();
    expect(norm(screen.getByTestId("total-yearly").textContent)).toBe("TRY 6,000.00");
    expect(screen.getByText("Total yearly expense")).toBeTruthy();
    expect(norm(screen.getByTestId("monthly").textContent)).toBe("TRY 500.00 per month");
    fireEvent.click(month);
    expect(norm(screen.getByTestId("total").textContent)).toBe("TRY 500.00");
  });

  it("does not count up without animation support (the real figure is shown at once)", async () => {
    await renderApp();
    expect(document.querySelector(".amount-anim")).toBeNull();
    expect(document.querySelector(".amount.counting")).toBeNull();
  });

  it("names a donut category in the centre on hover, with its API amount", async () => {
    await renderApp();
    const row = screen.getByText("Video & TV").closest("li")!;
    fireEvent.mouseEnter(row);
    expect(row.className).toContain("on");
    const centre = document.querySelector(".donut-center")!;
    expect(centre.getAttribute("aria-hidden")).toBe("true");
    expect(norm(centre.textContent)).toContain("TRY 100.00");
    expect(norm(centre.textContent)).toContain("20% of the monthly total");
    fireEvent.mouseLeave(row.parentElement!);
    expect(document.querySelector(".donut-center")).toBeNull();
  });

  it("shows the days to the next planned payment as a ring in the detail panel", async () => {
    await renderApp();
    go("Subscriptions");
    fireEvent.click(screen.getByRole("link", { name: "Spotify" }));
    const cd = await screen.findByTestId("detail-countdown");
    expect(norm(cd.textContent)).toContain("Next payment");
    expect(norm(cd.textContent)).toContain("tomorrow · TRY 60.00");
  });

  it("draws the undo window as a line in the toast", async () => {
    await renderApp();
    go("Subscriptions");
    fireEvent.click(screen.getAllByRole("button", { name: "Pause" })[0]!);
    const toast = await screen.findByRole("status");
    await within(toast.parentElement!).findByRole("button", { name: "Undo" });
    expect(toast.parentElement!.querySelector(".toast-time")?.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("QA fixes on PR #109", () => {
  it("gives each page button one accessible name (the rail tooltip is the button's own label)", async () => {
    await renderApp();
    const nav = screen.getByRole("navigation");
    const names = within(nav).getAllByRole("button").map((b) => norm(b.textContent));
    expect(names).toEqual(["Dashboard", "Subscriptions", "Calendar", "Simulator"]);
    expect(within(nav).getByRole("button", { name: "Subscriptions" })).toBeTruthy();
    // data-label is a plain attribute (kept for the PR #109 QA scripts); it adds nothing to the name.
    for (const b of within(nav).getAllByRole("button")) expect(b.getAttribute("data-label")).toBe(norm(b.textContent));
  });

  it("#102: cancelling a subscription still in its free trial tells the avoided charge in the status message", async () => {
    await renderApp();
    go("Subscriptions");
    const row = screen.getByRole("link", { name: "Apple Music" }).closest("article")!;
    fireEvent.click(within(row).getByRole("button", { name: "Mark as cancelled" }));
    const toast = await screen.findByRole("status");
    await waitFor(() => expect(norm(toast.textContent)).toContain("Apple Music: You avoided a future charge of TRY 80.00 by canceling your free trial."));
    // Shown with the change only, not kept on the page (QA acceptance for #102).
    expect(within(row).queryByText(/avoided a future charge/)).toBeNull();
  });

  it("#102: a paid subscription that is cancelled gets no avoided-charge text", async () => {
    await renderApp();
    go("Subscriptions");
    const row = screen.getByRole("link", { name: "Spotify" }).closest("article")!;
    fireEvent.click(within(row).getByRole("button", { name: "Mark as cancelled" }));
    const toast = await screen.findByRole("status");
    await waitFor(() => expect(norm(toast.textContent)).toContain("Status changed to Cancelled."));
    expect(norm(toast.textContent)).not.toContain("avoided");
    expect(screen.queryByText(/avoided a future charge/)).toBeNull();
  });
});

describe("QA fixes on PR #109 (2)", () => {
  it("#102: a cancelled trial no longer shows the trial countdown badge", async () => {
    subs[1] = { ...subs[1]!, status: "CANCELLED" };
    await renderApp();
    go("Subscriptions");
    const row = screen.getByRole("link", { name: "Apple Music" }).closest("article")!;
    expect(within(row).queryByText(/Trial:/)).toBeNull();
    expect(within(row).queryByText(/avoided a future charge/)).toBeNull();
  });
});

describe("#102 from the edit form (QA on develop)", () => {
  async function cancelFromDetailEdit(name: string) {
    await renderApp();
    go("Subscriptions");
    fireEvent.click(screen.getByRole("link", { name }));
    const sheet = await screen.findByRole("dialog", { name });
    fireEvent.click(within(sheet).getByRole("button", { name: "Edit" }));
    const form = await screen.findByRole("dialog", { name: /Edit/ });
    fireEvent.change(within(form).getByLabelText("Status"), { target: { value: "CANCELLED" } });
    fireEvent.click(within(form).getByRole("button", { name: "Save" }));
    const toast = await screen.findByRole("status");
    return toast;
  }

  it("detail panel → Edit → Cancelled on a free trial shows the avoided charge and Undo", async () => {
    const toast = await cancelFromDetailEdit("Apple Music");
    await waitFor(() => expect(norm(toast.textContent)).toContain("Apple Music: You avoided a future charge of TRY 80.00 by canceling your free trial."));
    expect(norm(toast.textContent)).toContain("Status changed to Cancelled.");
    const undo = within(toast.parentElement!).getByRole("button", { name: "Undo" });
    fireEvent.click(undo);
    await waitFor(() => expect(calls.filter((c) => c.method === "PATCH").map((c) => (c.body as { status?: string }).status)).toEqual(["CANCELLED", "ACTIVE"]));
  });

  it("a paid subscription cancelled from the edit form gets the status message and Undo, no avoided charge", async () => {
    const toast = await cancelFromDetailEdit("Spotify");
    await waitFor(() => expect(norm(toast.textContent)).toContain("Status changed to Cancelled."));
    expect(norm(toast.textContent)).not.toContain("avoided");
    expect(within(toast.parentElement!).getByRole("button", { name: "Undo" })).toBeTruthy();
  });
});

describe("PR A: glass interactions (visual only; names, roles and values unchanged)", () => {
  it("sliding pill: a decorative thumb behind the pressed filter; buttons and aria-pressed unchanged", async () => {
    // jsdom has no layout; give buttons a width so the thumb is measured.
    const ow = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth")!;
    Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get: () => 60 });
    onTestFinished(() => { Object.defineProperty(HTMLElement.prototype, "offsetWidth", ow); });
    await renderApp();
    go("Subscriptions");
    const group = screen.getByRole("group", { name: /filter/i });
    const thumb = group.querySelector(".seg-thumb")!;
    expect(thumb.getAttribute("aria-hidden")).toBe("true");
    expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual(["All", "Active", "Paused", "Cancelled"]);
    fireEvent.click(within(group).getByRole("button", { name: "Paused" }));
    expect(within(group).getByRole("button", { name: "Paused" }).getAttribute("aria-pressed")).toBe("true");
    expect(group.querySelectorAll(".seg-thumb")).toHaveLength(1);
  });

  it("detail panel offers Mark as cancelled like the row, in the same order (Edit first, Delete last)", async () => {
    await renderApp();
    go("Subscriptions");
    fireEvent.click(screen.getByRole("link", { name: "Spotify" }));
    const sheet = await screen.findByRole("dialog", { name: "Spotify" });
    const names = [...sheet.querySelectorAll(".sheet-actions button")].map((b) => b.textContent);
    expect(names).toEqual(["Edit", "Pause", "Mark as cancelled", "Simulate cancelling", "Delete"]);
    fireEvent.click(within(sheet).getByRole("button", { name: "Mark as cancelled" }));
    await waitFor(() => expect(calls.some((c) => c.method === "PATCH" && (c.body as { status?: string }).status === "CANCELLED")).toBe(true));
  });

  it("calendar: hovering a day shows its payments with forecast amounts, aria-hidden; leaving hides it", async () => {
    vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-11-30T09:00:00Z"));
    await renderApp();
    go("Calendar");
    fireEvent.click(screen.getByRole("button", { name: /next month/i }));
    const cell = document.querySelector('[data-day="2026-12-03"]')!;
    expect(cell.querySelector(".cal-pop")).toBeNull();
    fireEvent.mouseEnter(cell);
    const pop = cell.querySelector(".cal-pop")!;
    expect(pop.getAttribute("aria-hidden")).toBe("true");
    expect(norm(pop.textContent)).toContain("Apple Music");
    expect(norm(pop.textContent)).toContain("TRY 80.00");
    fireEvent.mouseLeave(cell);
    expect(cell.querySelector(".cal-pop")).toBeNull();
  });

  it("top bar shows the page name only after scrolling, aria-hidden; the page h1 stays", async () => {
    await renderApp();
    expect(document.querySelector(".topbar-title")).toBeNull();
    Object.defineProperty(window, "scrollY", { value: 200, configurable: true });
    fireEvent.scroll(window);
    await waitFor(() => expect(document.querySelector(".topbar-title")).not.toBeNull());
    expect(document.querySelector(".topbar-title")!.getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    fireEvent.scroll(window);
    await waitFor(() => expect(document.querySelector(".topbar-title")).toBeNull());
  });

  it("empty states keep their text and add only decorative drawings", async () => {
    insights = [];
    await renderApp();
    const art = document.querySelector(".empty-ill svg.ill")!;
    expect(art.getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText(/no savings suggestions|no suggestions/i)).toBeTruthy();
  });
});

describe("PR B: bottom sheet drag and row context menu (extra ways in; buttons, names and order unchanged)", () => {
  // jsdom 25 has no PointerEvent; a MouseEvent with pointerId and pointerType is enough for React.
  const usePointerEvents = () => {
    class FakePointerEvent extends MouseEvent {
      pointerId: number; pointerType: string;
      constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 1; this.pointerType = init.pointerType ?? "mouse"; }
    }
    vi.stubGlobal("PointerEvent", FakePointerEvent);
  };
  const row = (name: string) => screen.getByRole("link", { name }).closest("article")!;

  it("right-click on a row opens a menu with the row's actions in order; arrows move, Escape closes and returns focus", async () => {
    await renderApp();
    go("Subscriptions");
    const before = [...row("Spotify").querySelectorAll(".sub-actions button")].map((b) => b.textContent);
    fireEvent.contextMenu(row("Spotify"), { clientX: 120, clientY: 200 });
    const menu = screen.getByRole("menu", { name: "Actions for Spotify" });
    const items = within(menu).getAllByRole("menuitem");
    expect(items.map((i) => i.textContent)).toEqual(["Show details", "Edit", "Pause", "Mark as cancelled", "Delete"]);
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(menu, { key: "ArrowUp" }); fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(document.activeElement).toBe(items[4]); // wraps to Delete
    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Spotify" }));
    expect([...row("Spotify").querySelectorAll(".sub-actions button")].map((b) => b.textContent)).toEqual(before);
  });

  it("menu actions go through the normal flows: Delete asks first, Pause sends the same PATCH", async () => {
    await renderApp();
    go("Subscriptions");
    fireEvent.contextMenu(row("Spotify"), { clientX: 10, clientY: 10 });
    fireEvent.click(within(screen.getByRole("menu")).getByRole("menuitem", { name: "Delete" }));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(await screen.findByRole("alertdialog", { name: "Delete this subscription?" })).toBeTruthy();
    expect(calls.some((c) => c.method === "DELETE")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Keep subscription" }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("link", { name: "Spotify" })));
    fireEvent.contextMenu(row("Spotify"), { clientX: 10, clientY: 10 });
    fireEvent.click(within(screen.getByRole("menu")).getByRole("menuitem", { name: "Pause" }));
    await waitFor(() => expect(calls.some((c) => c.method === "PATCH" && (c.body as { status?: string }).status === "PAUSED")).toBe(true));
  });

  it("keyboard (Menu key / Shift+F10 on the name link) opens it too; Tab closes it", async () => {
    await renderApp();
    go("Subscriptions");
    const link = screen.getByRole("link", { name: "Apple Music" });
    link.focus();
    fireEvent.contextMenu(link); // keyboard-opened: no pointer position
    const menu = screen.getByRole("menu", { name: "Actions for Apple Music" });
    expect(document.activeElement).toBe(within(menu).getAllByRole("menuitem")[0]);
    fireEvent.keyDown(menu, { key: "Tab" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(link);
  });

  it("long-press on a touch screen opens the menu and the lifted finger does not open the detail panel", async () => {
    usePointerEvents();
    await renderApp();
    go("Subscriptions");
    const link = screen.getByRole("link", { name: "Spotify" });
    fireEvent.pointerDown(link, { pointerId: 7, pointerType: "touch", clientX: 50, clientY: 60 });
    await act(() => new Promise((r) => setTimeout(r, 560)));
    fireEvent.pointerUp(link, { pointerId: 7, pointerType: "touch" });
    fireEvent.click(link);
    expect(screen.getByRole("menu", { name: "Actions for Spotify" })).toBeTruthy();
    expect(screen.queryByRole("dialog", { name: "Spotify" })).toBeNull();
    // A short tap is still a tap.
    fireEvent.pointerDown(document.body, { pointerId: 8, pointerType: "touch" }); // closes the menu
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.click(link);
    expect(await screen.findByRole("dialog", { name: "Spotify" })).toBeTruthy();
  });

  it("phone: pulling the sheet down far enough closes it, a small pull springs back; desktop is unchanged", async () => {
    usePointerEvents();
    const oh = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight")!;
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get: () => 700 });
    onTestFinished(() => { Object.defineProperty(HTMLElement.prototype, "offsetHeight", oh); });
    let phone = true;
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("max-width") ? phone : q.includes("reduced-motion"), media: q, addEventListener: () => {}, removeEventListener: () => {} }));
    await renderApp();
    go("Subscriptions");
    screen.getByRole("link", { name: "Spotify" }).focus();
    fireEvent.click(screen.getByRole("link", { name: "Spotify" }));
    const sheet = await screen.findByRole("dialog", { name: "Spotify" });
    const grab = sheet.querySelector(".sheet-grab")!;
    expect(grab.getAttribute("aria-hidden")).toBe("true");
    const pull = (dy: number) => {
      fireEvent.pointerDown(grab, { pointerId: 1, pointerType: "touch", button: 0, clientY: 100 });
      fireEvent.pointerMove(grab, { pointerId: 1, pointerType: "touch", clientY: 100 + dy });
      fireEvent.pointerUp(grab, { pointerId: 1, pointerType: "touch", clientY: 100 + dy });
    };
    pull(20);
    expect(screen.getByRole("dialog", { name: "Spotify" })).toBeTruthy();
    expect((sheet as HTMLElement).style.transform).toBe("");
    phone = false;
    pull(300);
    expect(screen.getByRole("dialog", { name: "Spotify" })).toBeTruthy();
    phone = true;
    pull(300);
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Spotify" })).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Spotify" }));
  });
});

describe("PR C: settings panel, keyboard shortcuts, year at a glance", () => {
  it("'?' opens the shortcuts window; single keys are ignored while typing or with a window open", async () => {
    await renderApp();
    go("Subscriptions");
    const search = screen.getByRole("searchbox");
    search.focus();
    fireEvent.keyDown(search, { key: "?" });
    fireEvent.keyDown(search, { key: "n" });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.keyDown(document.body, { key: "?", shiftKey: true });
    const sc = screen.getByRole("dialog", { name: "Keyboard shortcuts" });
    expect(norm(sc.textContent)).toContain("Add a subscription");
    expect([...sc.querySelectorAll("dt")].map((d) => d.textContent)).toEqual(["CtrlK", "CtrlP", "?", "N", "1234", "/", "J", "K", "Enter", "ShiftF10", "Esc"]);
    fireEvent.keyDown(document.body, { key: "n" }); // a window is open: no Add form
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("N opens the Add form, 1–4 switch pages, J/K move through the rows, '/' focuses the search", async () => {
    await renderApp();
    fireEvent.keyDown(document.body, { key: "3" });
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Payment calendar"));
    fireEvent.keyDown(document.body, { key: "2" });
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Subscriptions"));
    fireEvent.keyDown(document.body, { key: "j" });
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Spotify" }));
    fireEvent.keyDown(document.activeElement!, { key: "j" });
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Apple Music" }));
    fireEvent.keyDown(document.activeElement!, { key: "k" });
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Spotify" }));
    fireEvent.keyDown(document.activeElement!, { key: "/", shiftKey: true }); // Turkish Q layout
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("searchbox")));
    (document.activeElement as HTMLElement).blur();
    fireEvent.keyDown(document.body, { key: "n" });
    expect(await screen.findByRole("dialog", { name: "Add subscription" })).toBeTruthy();
  });

  it("settings panel: theme, surfaces, language and currency apply at once and the top-bar controls stay", async () => {
    await renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    const set = screen.getByRole("dialog", { name: "Settings" });
    fireEvent.click(within(set).getByRole("radio", { name: "Dark" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("sts.theme")).toBe("dark");
    fireEvent.click(within(set).getByRole("radio", { name: "Solid" }));
    expect(document.documentElement.dataset.glass).toBe("solid");
    fireEvent.click(within(set).getByRole("radio", { name: "USD" }));
    expect(localStorage.getItem("sts.base")).toBe("USD");
    await waitFor(() => expect(calls.some((c) => c.url.includes("baseCurrency=USD"))).toBe(true));
    fireEvent.click(within(set).getByRole("radio", { name: "Türkçe" }));
    expect(await screen.findByRole("dialog", { name: "Ayarlar" })).toBeTruthy();
    expect(within(screen.getByRole("dialog")).getByRole("radio", { name: "Türkçe" })).toHaveProperty("checked", true);
    fireEvent.click(screen.getByRole("button", { name: "Tamam" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    // Existing controls are still there.
    expect(screen.getByRole("button", { name: "TR" })).toBeTruthy();
    expect((screen.getByRole("combobox", { name: /para birimi/i }) as HTMLSelectElement).value).toBe("USD");
  });

  it("year at a glance: one button per forecast month with the payment count only; choosing one opens it above", async () => {
    await renderApp();
    go("Calendar");
    const map = screen.getByRole("region", { name: "Year at a glance" });
    const months = within(map).getAllByRole("button");
    expect(months).toHaveLength(3);
    expect(months.map((b) => norm(b.textContent))).toEqual(["November 2026No payments", "December 20262 payments", "January 20271 payment"]);
    expect(norm(map.textContent)).not.toMatch(/TRY|₺/);
    expect(months[0]!.getAttribute("aria-current")).toBe("true");
    fireEvent.click(months[2]!);
    expect(screen.getByRole("heading", { level: 2, name: "January 2027" })).toBeTruthy();
    expect(months[2]!.getAttribute("aria-current")).toBe("true");
    expect(map.querySelector(".ym-dots")!.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("PR D: sample data, print, installable app", () => {
  it("'Try with sample data' adds 6 clearly named examples through the normal POST; a 409 is skipped", async () => {
    subs = [];
    let n = 0;
    vi.stubGlobal("fetch", vi.fn((url: string, init: RequestInit = {}) => {
      if (url === "/subscriptions" && init.method === "POST") {
        const body = JSON.parse(init.body as string);
        calls.push({ url, method: "POST", body });
        if (body.name.startsWith("Spotify")) return Promise.resolve(new Response(JSON.stringify({ type: "about:blank", title: "Conflict", status: 409, code: "DUPLICATE_SUBSCRIPTION" }), { status: 409 }));
        const created = { ...body, id: `SUB-S${++n}`, status: "ACTIVE" };
        subs.push(created);
        return Promise.resolve(new Response(JSON.stringify(created), { status: 201 }));
      }
      return fakeFetch(url, init);
    }));
    render(<I18nProvider><App /></I18nProvider>);
    const btn = await screen.findByRole("button", { name: "Try with sample data" });
    expect(btn.getAttribute("aria-describedby")).toBe("sample-hint");
    fireEvent.click(btn);
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Added 5 sample subscriptions. Edit or delete them any time."));
    const posts = calls.filter((c) => c.method === "POST").map((c) => c.body as { name: string; price: number; currency: string; trialEndsAt?: string });
    expect(posts).toHaveLength(6);
    expect(posts.every((p) => p.name.endsWith(" (sample)"))).toBe(true);
    expect(posts.some((p) => p.currency === "USD")).toBe(true);
    expect(posts.filter((p) => p.trialEndsAt)).toHaveLength(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("printing switches to the light, solid look and puts the screen settings back afterwards", async () => {
    localStorage.setItem("sts.theme", "dark"); localStorage.setItem("sts.glass", "glass");
    await renderApp();
    expect(document.documentElement.dataset.theme).toBe("dark");
    window.dispatchEvent(new Event("beforeprint"));
    window.dispatchEvent(new Event("beforeprint")); // a second one must not overwrite the saved look
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.dataset.glass).toBe("solid");
    window.dispatchEvent(new Event("afterprint"));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.dataset.glass).toBe("glass");
    expect(document.querySelector(".page-head")!.getAttribute("data-print")).toMatch(/^Printed on .+\. Amounts in TRY\.$/);
  });

  it("web app manifest: own icons, standalone, no service worker", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const root = path.resolve(__dirname, "../..");
    const m = JSON.parse(fs.readFileSync(path.join(root, "public/manifest.webmanifest"), "utf8"));
    expect(m.display).toBe("standalone");
    expect(m.start_url).toBe("/");
    for (const icon of m.icons) expect(fs.existsSync(path.join(root, "public", icon.src))).toBe(true);
    expect(m.icons.some((i: { purpose: string; sizes: string }) => i.purpose === "maskable" && i.sizes === "512x512")).toBe(true);
    const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(html).not.toMatch(/serviceWorker/);
    expect(fs.readdirSync(path.join(root, "src"), { recursive: true }).some((f) => /sw\.|service-?worker/i.test(String(f)))).toBe(false);
  });
});

describe("original price note (team request)", () => {
  it("switching the base currency says what changes and the list says prices stay in their own currency", async () => {
    await renderApp();
    fireEvent.change(screen.getByRole("combobox", { name: /base currency/i }), { target: { value: "USD" } });
    expect(screen.getByRole("status").textContent).toBe("Base currency: USD. Totals and charts are converted; each subscription keeps its own price and currency.");
    go("Subscriptions");
    expect(screen.getByTestId("currency-note").textContent).toBe("Prices are shown as entered, in each subscription's own currency. Totals on the Dashboard are converted to USD.");
    // Rows still show the price as entered (Spotify TRY 60.00), not a converted amount.
    expect(norm(screen.getByRole("link", { name: "Spotify" }).closest("article")!.textContent)).toMatch(/TRY\s?60\.00/);
  });
});
describe("view transitions: no unhandled rejections (E2E smoke on develop)", () => {
  it("an aborted or skipped transition leaves no unhandled promise rejection", async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (e: unknown) => { unhandled.push(e); };
    process.on("unhandledRejection", onUnhandled);
    onTestFinished(() => { process.off("unhandledRejection", onUnhandled); });
    const abort = () => Promise.reject(new DOMException("Transition was aborted because of invalid state. Viewport size changed", "InvalidStateError"));
    Object.defineProperty(document, "startViewTransition", { configurable: true, writable: true,
      value: (cb: () => void) => { cb(); return { skipTransition: () => {}, finished: abort(), ready: abort(), updateCallbackDone: abort() }; } });
    onTestFinished(() => { Reflect.deleteProperty(document, "startViewTransition"); });
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: false, media: q, addEventListener: () => {}, removeEventListener: () => {} }));
    await renderApp();
    go("Subscriptions");
    go("Calendar");
    window.dispatchEvent(new Event("resize"));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Payment calendar");
    expect(unhandled).toEqual([]);
  });
});

describe("QA P2 fixes (Pelin, 10 Dec)", () => {
  it("pressing 2 then 3 at once ends on page 3: a skipped transition's late update does not win", async () => {
    const pending: (() => void)[] = [];
    Object.defineProperty(document, "startViewTransition", { configurable: true, writable: true,
      value: (cb: () => void) => { pending.push(cb); const ok = Promise.resolve(); return { skipTransition: () => {}, finished: ok, ready: ok, updateCallbackDone: ok }; } });
    onTestFinished(() => { Reflect.deleteProperty(document, "startViewTransition"); });
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: false, media: q, addEventListener: () => {}, removeEventListener: () => {} }));
    await renderApp();
    fireEvent.keyDown(document.body, { key: "2" });
    fireEvent.keyDown(document.body, { key: "3" });
    act(() => { pending.splice(0).forEach((cb) => cb()); }); // the skipped transition's callback runs late
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Payment calendar");
    fireEvent.keyDown(document.body, { key: "3" }); // same page: nothing to do
    fireEvent.keyDown(document.body, { key: "2" });
    act(() => { pending.splice(0).forEach((cb) => cb()); });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Subscriptions");
  });

  it("Tab in the row menu is not cancelled: focus returns to the row so the browser moves on in one press", async () => {
    await renderApp();
    go("Subscriptions");
    const link = screen.getByRole("link", { name: "Spotify" });
    for (const shiftKey of [false, true]) {
      link.focus();
      fireEvent.contextMenu(link);
      const menu = screen.getByRole("menu");
      const notCancelled = fireEvent.keyDown(menu, { key: "Tab", shiftKey });
      expect(notCancelled).toBe(true);
      expect(document.activeElement).toBe(link);
      expect(screen.queryByRole("menu")).toBeNull();
    }
  });
});
describe("#137: a base-currency switch never removes Undo", () => {
  for (const [action, label] of [["pause", "Pause"], ["cancel", "Mark as cancelled"]] as const) {
    it(`after ${action}, switching the base currency keeps the message and its Undo`, async () => {
      await renderApp();
      go("Subscriptions");
      const row = screen.getByRole("link", { name: "Spotify" }).closest("article")!;
      fireEvent.click(within(row as HTMLElement).getByRole("button", { name: label }));
      const undo = await screen.findByRole("button", { name: "Undo" });
      const before = screen.getByRole("status").textContent;
      fireEvent.change(screen.getByRole("combobox", { name: /base currency/i }), { target: { value: "EUR" } });
      expect(screen.getByRole("button", { name: "Undo" })).toBe(undo);
      expect(screen.getByRole("status").textContent).toBe(before);
      expect(screen.getByTestId("currency-note").textContent).toContain("EUR");
      const patches = calls.filter((c) => c.method === "PATCH").length;
      fireEvent.click(undo);
      await waitFor(() => expect(calls.filter((c) => c.method === "PATCH").length).toBe(patches + 1));
    });
  }
});
