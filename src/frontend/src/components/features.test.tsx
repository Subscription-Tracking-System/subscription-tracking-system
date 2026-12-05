// @vitest-environment jsdom
// Sprint 3 scope addition: features 1-8 in the UI (categories, trials, calendar and reminders,
// savings assistant, forecast, simulator, budget, popular services).
import { signIn } from "../lib/session";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import type { Budget, DashboardSummary, Forecast, Insight, Subscription } from "../api/types";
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
  if (url.startsWith("/subscriptions/") && method === "PATCH") return json(200, { ...subs[0], ...body });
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

describe("dashboard (features 1, 3, 4, 5, 7)", () => {
  it("shows the yearly total, the category split and the 12-month forecast", async () => {
    await renderApp();
    expect(norm(screen.getByTestId("yearly").textContent)).toBe("TRY 6,000.00 per year");
    const cats = screen.getByRole("heading", { name: "Spending by category" }).closest("article")!;
    expect(within(cats).getByText("Music")).not.toBeNull();
    expect(within(cats).getByText("80%")).not.toBeNull();
    expect(within(cats).getByRole("img", { name: "Monthly spending by category" })).not.toBeNull();
    expect(norm(screen.getByTestId("forecast-total").textContent)).toBe("Next 12 months: TRY 1,140.00");
    // US-10: the period is named so the total can be checked month by month.
    expect(norm(screen.getByTestId("forecast-period").textContent)).toBe("Period: November 2026 – January 2027, the current month included.");
    expect(screen.getAllByRole("row").length).toBeGreaterThan(3); // accessible table of the bars
  });

  it("reminds about payments in the next 7 days and an ending free trial", async () => {
    await renderApp();
    const box = screen.getByRole("heading", { name: "Upcoming payments" }).closest("article")!;
    const rows = within(box).getAllByRole("listitem").map((li) => norm(li.textContent));
    expect(rows).toEqual([
      expect.stringMatching(/^Tomorrow.*Spotify/),
      expect.stringMatching(/^In 3 days.*Apple Music/),
      expect.stringMatching(/^In 5 days.*Apple Music.*Free trial ends/),
    ]);
  });

  it("words every savings suggestion and translates it", async () => {
    await renderApp();
    expect(norm(screen.getByTestId("insight-SAME_CATEGORY").textContent)).toBe("You have 2 subscriptions in Music (Spotify, Apple Music). Keeping only one could save up to TRY 960.00 per year.");
    expect(norm(screen.getByTestId("insight-PRICE_INCREASE").textContent)).toBe("Spotify went up from TRY 50.00 to TRY 60.00: TRY 120.00 more per year.");
    expect(norm(screen.getByTestId("insight-TRIAL_ENDING").textContent)).toContain("Apple Music ends on Dec 5, 2026");
    expect(norm(screen.getByTestId("insight-HIGH_SHARE").textContent)).toBe("Apple Music is 57.1% of your monthly total (TRY 960.00 per year).");
    expect(norm(screen.getByTestId("insight-BUDGET_EXCEEDED").textContent)).toContain("TRY 1,200.00 extra per year");
    fireEvent.click(within(screen.getByRole("banner")).getByText("TR"));
    await waitFor(() => expect(norm(screen.getByTestId("insight-HIGH_SHARE").textContent)).toBe("Apple Music, aylık toplamınızın %57,1 kadarı (yılda ₺960,00)."));
  });

  it("sets, shows and removes the monthly budget", async () => {
    await renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Set budget" }));
    const dlg = screen.getByRole("dialog", { name: "Monthly budget" });
    fireEvent.change(within(dlg).getByLabelText("Limit per month"), { target: { value: "0" } });
    fireEvent.click(within(dlg).getByText("Save"));
    expect(within(dlg).getByRole("alert").textContent).toBe("Enter an amount greater than zero.");
    expect(calls.some((c) => c.method === "PUT")).toBe(false);

    summary = { ...summary, budget: { limit: 550, spent: 500, remaining: 50, usedPercent: 90.9, status: "WARNING" } };
    fireEvent.change(within(dlg).getByLabelText("Limit per month"), { target: { value: "550" } });
    fireEvent.click(within(dlg).getByText("Save"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(calls.find((c) => c.method === "PUT")!.body).toEqual({ amount: 550, currency: "TRY" });
    const card = screen.getByTestId("budget");
    expect(norm(card.textContent)).toContain("TRY 500.00 of TRY 550.00");
    expect(within(card).getByRole("meter", { name: "Budget used" }).getAttribute("aria-valuenow")).toBe("91");
    expect(within(card).getByRole("alert").textContent).toBe("You are close to your budget (90.9%).");

    summary = { ...summary, budget: undefined };
    fireEvent.click(within(card).getByText("Remove"));
    await waitFor(() => expect(screen.queryByTestId("budget")).toBeNull());
    expect(calls.some((c) => c.method === "DELETE" && c.url === "/budget")).toBe(true);
  });

  it("shows an exceeded budget as such", async () => {
    summary = { ...summary, budget: { limit: 400, spent: 500, remaining: -100, usedPercent: 125, status: "EXCEEDED" } };
    budget = { amount: 400, currency: "TRY" };
    await renderApp();
    const card = screen.getByTestId("budget");
    expect(norm(card.textContent)).toContain("TRY 100.00 over the limit");
    expect(within(card).getByRole("alert").textContent).toBe("Budget exceeded (125%).");
    fireEvent.click(within(card).getByText("Change"));
    expect((screen.getByLabelText("Limit per month") as HTMLInputElement).value).toBe("400");
  });
});

describe("budget ring and meter (#79, #104, SRS v0.6 US-11)", () => {
  // Thresholds from SRS v0.6: green below 80%, orange from 80% to 100%, red above 100%.
  for (const [pct, level, now] of [[79, "OK", "79"], [80, "WARNING", "80"], [100, "WARNING", "100"], [101, "EXCEEDED", "100"]] as const) {
    it(`shows ${pct}% as ${level} and keeps the meter value within 0..100`, async () => {
      summary = { ...summary, budget: { limit: 1000, spent: pct * 10, remaining: 1000 - pct * 10, usedPercent: pct, status: level } };
      budget = { amount: 1000, currency: "TRY" };
      await renderApp();
      const card = screen.getByTestId("budget");
      expect(card.classList.contains(level)).toBe(true);
      expect(screen.getByTestId("budget-ring").getAttribute("data-level")).toBe(level);
      expect(screen.getByTestId("budget-ring").getAttribute("aria-hidden")).toBe("true");
      expect(norm(screen.getByTestId("budget-ring").textContent)).toBe(`${pct}%`);
      const meter = within(card).getByRole("meter", { name: "Budget used" });
      expect([meter.getAttribute("aria-valuemin"), meter.getAttribute("aria-valuemax"), meter.getAttribute("aria-valuenow")]).toEqual(["0", "100", now]);
      expect(meter.getAttribute("aria-valuetext")).toBe(`${pct}%`); // the real value, e.g. 101%
    });
  }
});

describe("payment calendar (feature 3)", () => {
  it("shows the month grid with payments and moves between months", async () => {
    await renderApp();
    go("Calendar");
    expect(screen.getByRole("heading", { level: 2, name: "November 2026" })).not.toBeNull();
    const next = screen.getByRole("button", { name: "Next month" });
    expect((screen.getByRole("button", { name: "Previous month" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(next);
    expect(screen.getByRole("heading", { level: 2, name: "December 2026" })).not.toBeNull();
    expect(norm(screen.getByTestId("calendar-total").textContent)).toBe("Total this month: TRY 140.00");
    const cell = document.querySelector('[data-day="2026-12-03"]')!;
    expect(cell.getAttribute("aria-label")).toBe("Dec 3, 2026, 1 payments");
    expect(cell.textContent).toContain("Apple Music");
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    fireEvent.click(next);
    expect((next as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("scenario simulator (feature 6)", () => {
  it("asks the API with the switched-off subscriptions and shows the saving", async () => {
    await renderApp();
    go("Simulator");
    await waitFor(() => expect(calls.some((c) => c.url === "/dashboard/simulation")).toBe(true));
    fireEvent.click(screen.getByRole("switch", { name: "Spotify" }));
    await waitFor(() => expect(norm(screen.getByTestId("sim-month").textContent)).toBe("TRY 100.00"));
    expect(norm(screen.getByTestId("sim-year").textContent)).toBe("TRY 1,200.00");
    expect(calls.filter((c) => c.url === "/dashboard/simulation").at(-1)!.body).toEqual({ baseCurrency: "TRY", excludeIds: ["SUB-1"] });
    fireEvent.click(screen.getByText("Reset"));
    await waitFor(() => expect(norm(screen.getByTestId("sim-month").textContent)).toBe("TRY 0.00"));
    expect(calls.some((c) => c.method === "PATCH" || c.method === "DELETE")).toBe(false); // nothing is stored
  });
});

describe("subscriptions grouped by category (#66, SRS v0.6 US-07)", () => {
  it("groups the list by category in the fixed order and keeps the status filter", async () => {
    subs = [
      ...subs,
      { id: "SUB-3", name: "Netflix", price: 199.99, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-10T00:00:00Z", status: "PAUSED", category: "VIDEO" },
      { id: "SUB-4", name: "Notion", price: 10, currency: "USD", billingCycle: "MONTHLY", renewalDate: "2026-12-12T00:00:00Z", status: "ACTIVE", category: "SOFTWARE" },
    ];
    await renderApp();
    go("Subscriptions");
    expect(screen.queryByTestId("grouped-list")).toBeNull(); // the flat list stays the default
    const toggle = screen.getByRole("button", { name: "Group by category" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    const grouped = screen.getByTestId("grouped-list");
    const headings = within(grouped).getAllByRole("heading", { level: 2 }).map((h) => norm(h.textContent));
    expect(headings).toEqual(["Video & TV (1)", "Music (2)", "Software (1)"]);
    const music = within(grouped).getByRole("region", { name: "Music (2)" });
    expect(within(music).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Spotify", "Apple Music"]);

    fireEvent.click(screen.getByRole("button", { name: "Paused" }));
    expect(within(screen.getByTestId("grouped-list")).getAllByRole("heading", { level: 2 }).map((h) => norm(h.textContent))).toEqual(["Video & TV (1)"]);
    fireEvent.click(toggle);
    expect(screen.queryByTestId("grouped-list")).toBeNull();
    expect(screen.getByTestId("sub-SUB-3")).not.toBeNull();
  });

  it("is in Turkish when the app is", async () => {
    localStorage.setItem("sts.lang", "tr-TR");
    await renderApp();
    go("Abonelikler");
    fireEvent.click(screen.getByRole("button", { name: "Kategoriye göre grupla" }));
    expect(within(screen.getByTestId("grouped-list")).getAllByRole("heading", { level: 2 }).map((h) => norm(h.textContent))).toEqual(["Müzik (2)"]);
  });
});

describe("scenario simulator and free trials (#102)", () => {
  it("shows an avoided future charge instead of a saving for a subscription still in its free trial", async () => {
    await renderApp();
    go("Simulator");
    await waitFor(() => expect(calls.some((c) => c.url === "/dashboard/simulation")).toBe(true));
    fireEvent.click(screen.getByRole("switch", { name: "Apple Music" }));
    await waitFor(() => expect(screen.queryByTestId("sim-avoided")).not.toBeNull());
    expect(norm(screen.getByTestId("sim-avoided").textContent)).toBe("Apple Music: You avoided a future charge of TRY 80.00 by canceling your free trial.");
    expect(screen.getByText("free trial ·")).not.toBeNull(); // the trial is marked next to the price, not in the switch name
    expect(screen.queryByTestId("sim-month")).toBeNull(); // no "Saving" row for an uncharged trial
    expect(screen.getByText("Free trials are not counted as savings because they have not been charged yet.")).not.toBeNull();

    // with a paid subscription switched off too, the saving counts only the paid one
    fireEvent.click(screen.getByRole("switch", { name: "Spotify" }));
    await waitFor(() => expect(norm(screen.getByTestId("sim-month").textContent)).toBe("TRY 100.00"));
    const sims = calls.filter((c) => c.url === "/dashboard/simulation").map((c) => (c.body as { excludeIds: string[] }).excludeIds.join(","));
    expect(sims.slice(-2)).toEqual(["SUB-1", "SUB-2,SUB-1"]); // saving with the paid one only, then the full scenario last
    expect(calls.some((c) => c.method === "PATCH" || c.method === "DELETE")).toBe(false);
  });

  it("treats a trial that has ended as a paid subscription", async () => {
    subs = subs.map((x) => (x.id === "SUB-2" ? { ...x, trialEndsAt: "2026-11-20T00:00:00Z" } : x));
    await renderApp();
    go("Simulator");
    fireEvent.click(screen.getByRole("switch", { name: "Apple Music" }));
    await waitFor(() => expect(norm(screen.getByTestId("sim-month").textContent)).toBe("TRY 100.00"));
    expect(screen.queryByTestId("sim-avoided")).toBeNull();
  });

  it("is in Turkish when the app is", async () => {
    localStorage.setItem("sts.lang", "tr-TR");
    await renderApp();
    go("Simülatör");
    fireEvent.click(screen.getByRole("switch", { name: "Apple Music" }));
    await waitFor(() => expect(screen.queryByTestId("sim-avoided")).not.toBeNull());
    expect(norm(screen.getByTestId("sim-avoided").textContent)).toBe("Apple Music: Ücretsiz denemenizi iptal ederek ₺80,00 tutarındaki gelecek bir ödemeden kaçındınız.");
  });
});

describe("form: popular services, category and free trial (features 2 and 8)", () => {
  it("fills name, category, currency and cycle from a popular service, then posts the trial end", async () => {
    await renderApp();
    fireEvent.click(screen.getAllByRole("button", { name: /Add subscription/ })[0]!);
    const dlg = screen.getByRole("dialog");
    fireEvent.change(within(dlg).getByRole("searchbox", { name: "Search services" }), { target: { value: "chatgpt" } });
    fireEvent.click(within(dlg).getByRole("button", { name: /ChatGPT Plus/ }));
    expect((within(dlg).getByLabelText("Service name") as HTMLInputElement).value).toBe("ChatGPT Plus");
    expect((within(dlg).getByLabelText("Category") as HTMLSelectElement).value).toBe("SOFTWARE");
    expect((within(dlg).getByLabelText("Currency") as HTMLSelectElement).value).toBe("USD");
    expect(document.activeElement).toBe(within(dlg).getByLabelText("Price"));

    fireEvent.change(within(dlg).getByLabelText("Price"), { target: { value: "20" } });
    fireEvent.change(within(dlg).getByLabelText("Next renewal date"), { target: { value: "2026-12-14" } });
    fireEvent.click(within(dlg).getByLabelText("This is a free trial"));
    fireEvent.click(within(dlg).getByText("Save"));
    expect(within(dlg).getByText("Choose when the free trial ends.")).not.toBeNull();
    fireEvent.change(within(dlg).getByLabelText("Trial ends on"), { target: { value: "2026-12-14" } });
    fireEvent.click(within(dlg).getByText("Save"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      name: "ChatGPT Plus", price: 20, currency: "USD", billingCycle: "MONTHLY", renewalDate: "2026-12-14T00:00:00Z", category: "SOFTWARE", trialEndsAt: "2026-12-14T00:00:00Z",
    });
  });

  it("shows no matches for an unknown service", async () => {
    await renderApp();
    fireEvent.click(screen.getAllByRole("button", { name: /Add subscription/ })[0]!);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search services" }), { target: { value: "zzz" } });
    expect(screen.getByText("No matching service. Type the name below.")).not.toBeNull();
  });

  it("edits the category and removes a trial with null", async () => {
    await renderApp();
    go("Subscriptions");
    const row = screen.getByTestId("sub-SUB-2");
    expect(norm(row.textContent)).toContain("Trial: 5 days left");
    expect(within(row).getByText("Music")).not.toBeNull();
    fireEvent.click(within(row).getByText("Edit"));
    const dlg = screen.getByRole("dialog");
    expect(within(dlg).queryByRole("searchbox")).toBeNull(); // popular services only when adding
    fireEvent.change(within(dlg).getByLabelText("Category"), { target: { value: "VIDEO" } });
    fireEvent.click(within(dlg).getByLabelText("This is a free trial"));
    fireEvent.click(within(dlg).getByText("Save"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(calls.find((c) => c.method === "PATCH")!.body).toEqual({ category: "VIDEO", trialEndsAt: null });
  });
});
