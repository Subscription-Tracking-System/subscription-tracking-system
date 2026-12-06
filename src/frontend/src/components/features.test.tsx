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
  it("FE-FOR-03 (US-10): keeps the forecast period and explanation aligned when switching from EN to TR", async () => {
    forecast.months = Array.from({ length: 12 }, (_, index) => ({
      month: new Date(Date.UTC(2026, 10 + index, 1)).toISOString().slice(0, 7),
      total: 0,
      payments: [],
    }));
    await renderApp();
    expect(screen.getByTestId("forecast-period").textContent).toBe(
      "Period: November 2026 – October 2027, the current month included.",
    );
    expect(screen.getByText(/^Each subscription is counted from its next payment date\./)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "TR" }));
    await waitFor(() => expect(screen.getByTestId("forecast-period").textContent).toBe(
      "Dönem: Kasım 2026 – Ekim 2027, içinde bulunulan ay dahil.",
    ));
    expect(screen.getByText(/^Her abonelik bir sonraki ödeme tarihinden itibaren sayılır\./)).toBeTruthy();
    const table = screen.getByRole("table", { name: "12 aylık harcama tahmini" });
    const months = within(table).getAllByRole("row").slice(1);
    expect(within(months[0]!).getByText("Kasım 2026")).toBeTruthy();
    expect(within(months[11]!).getByText("Ekim 2027")).toBeTruthy();
  });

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

  it("FE-CAT-01 (US-07): displays category amounts and shares after subscription writes", async () => {
    // Arrange
    const originalCategories = summary.byCategory!;
    const setSoftwareTotal = (monthlyTotal: number) => {
      summary = { ...summary, byCategory: [...originalCategories, { category: "SOFTWARE", monthlyTotal, count: 1 }] };
    };
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit = {}) => {
      if (url === "/subscriptions/SUB-9" && init.method === "DELETE") {
        subs = subs.filter((sub) => sub.id !== "SUB-9");
        summary = { ...summary, byCategory: originalCategories };
        return new Response(null, { status: 204 });
      }
      const response = await fakeFetch(url, init);
      if (url === "/subscriptions" && init.method === "POST" && response.ok) {
        const created: Subscription = await response.clone().json();
        subs.push(created);
        setSoftwareTotal(created.price);
      }
      if (url === "/subscriptions/SUB-9" && init.method === "PATCH" && response.ok) {
        const changes: Partial<Subscription> = JSON.parse(String(init.body));
        subs = subs.map((sub) => sub.id === "SUB-9" ? { ...sub, ...changes } : sub);
        const edited = subs.find((sub) => sub.id === "SUB-9")!;
        setSoftwareTotal(edited.price);
        return Response.json(edited);
      }
      return response;
    }));
    await renderApp();
    const legend = () => within(screen.getByRole("article", { name: "Spending by category" }))
      .getAllByRole("listitem")
      .map((item) => Array.from(item.children).slice(1).map((field) => norm(field.textContent)));
    const originalLegend = [["Music", "TRY 400.00", "80%"], ["Video & TV", "TRY 100.00", "20%"]];
    expect(legend()).toEqual(originalLegend);

    // Act and assert: add a subscription in a new category.
    fireEvent.click(screen.getAllByRole("button", { name: /Add subscription/ })[0]!);
    const add = within(screen.getByRole("dialog"));
    fireEvent.change(add.getByLabelText("Service name"), { target: { value: "QA Software" } });
    fireEvent.change(add.getByLabelText("Category"), { target: { value: "SOFTWARE" } });
    fireEvent.change(add.getByLabelText("Price"), { target: { value: "100" } });
    fireEvent.change(add.getByLabelText("Next renewal date"), { target: { value: "2026-12-14" } });
    fireEvent.click(add.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(legend()).toEqual([
      ["Music", "TRY 400.00", "67%"], ["Video & TV", "TRY 100.00", "17%"], ["Software", "TRY 100.00", "17%"],
    ]));

    // Act and assert: change that subscription's price.
    go("Subscriptions");
    fireEvent.click(within(screen.getByTestId("sub-SUB-9")).getByRole("button", { name: "Edit" }));
    const edit = within(screen.getByRole("dialog"));
    fireEvent.change(edit.getByLabelText("Price"), { target: { value: "300" } });
    fireEvent.click(edit.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    go("Dashboard");
    expect(legend()).toEqual([
      ["Music", "TRY 400.00", "50%"], ["Video & TV", "TRY 100.00", "13%"], ["Software", "TRY 300.00", "38%"],
    ]);

    // Act and assert: remove the subscription and verify the original split.
    go("Subscriptions");
    fireEvent.click(within(screen.getByTestId("sub-SUB-9")).getByRole("button", { name: "Delete" }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete permanently" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    go("Dashboard");
    expect(legend()).toEqual(originalLegend);
  });

  it("FE-FOR-01 (US-10): displays exactly 12 forecast months and their API amounts in order", async () => {
    // Arrange
    const monthKeys = ["2026-11", "2026-12", "2027-01", "2027-02", "2027-03", "2027-04",
      "2027-05", "2027-06", "2027-07", "2027-08", "2027-09", "2027-10"];
    const amounts = [0, 140, 90, 40, 50, 70, 60, 110, 80, 30, 20, 10];
    forecast = { ...forecast, total: 700, months: monthKeys.map((month, index) => ({
      month, total: amounts[index]!, payments: [],
    })) };

    // Act
    await renderApp();

    // Assert
    const table = within(screen.getByRole("table", { name: "12-month forecast" }));
    const rows = table.getAllByRole("row").slice(1);
    expect(rows).toHaveLength(12);
    expect(rows.map((row) => within(row).getAllByRole("cell").map((cell) => norm(cell.textContent)))).toEqual([
      ["November 2026", "TRY 0.00"], ["December 2026", "TRY 140.00"],
      ["January 2027", "TRY 90.00"], ["February 2027", "TRY 40.00"],
      ["March 2027", "TRY 50.00"], ["April 2027", "TRY 70.00"],
      ["May 2027", "TRY 60.00"], ["June 2027", "TRY 110.00"],
      ["July 2027", "TRY 80.00"], ["August 2027", "TRY 30.00"],
      ["September 2027", "TRY 20.00"], ["October 2027", "TRY 10.00"],
    ]);
  });

  it("FE-FOR-02 (US-10): displays the refreshed forecast after a subscription price change", async () => {
    // Arrange
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit = {}) => {
      const response = await fakeFetch(url, init);
      if (url === "/subscriptions/SUB-1" && init.method === "PATCH" && response.ok) {
        forecast = { ...forecast, total: 1175, months: forecast.months.map((month) =>
          month.month === "2026-12" ? { ...month, total: 175 } : month) };
      }
      return response;
    }));
    await renderApp();
    const decemberCells = () => {
      const table = within(screen.getByRole("table", { name: "12-month forecast" }));
      return within(table.getByRole("row", { name: /December 2026/ }))
        .getAllByRole("cell").map((cell) => norm(cell.textContent));
    };
    expect(decemberCells()).toEqual(["December 2026", "TRY 140.00"]);

    // Act
    go("Subscriptions");
    fireEvent.click(within(screen.getByTestId("sub-SUB-1")).getByRole("button", { name: "Edit" }));
    const edit = within(screen.getByRole("dialog"));
    fireEvent.change(edit.getByLabelText("Price"), { target: { value: "95" } });
    fireEvent.click(edit.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    go("Dashboard");

    // Assert
    expect(decemberCells()).toEqual(["December 2026", "TRY 175.00"]);
    expect(norm(screen.getByTestId("forecast-total").textContent)).toBe("Next 12 months: TRY 1,175.00");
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

  it("FE-SAV-01: displays savings suggestions without modifying subscriptions and translates them", async () => {
    // Arrange: the default mock contains all supported suggestion types.
    // Act
    await renderApp();
    // Assert
    expect(calls.some((request) => request.url.startsWith("/dashboard/insights") && request.method === "GET")).toBe(true);
    expect(calls.filter((request) => request.url.startsWith("/subscriptions") && request.method !== "GET")).toEqual([]);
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

  it("FE-SAV-01 (US-13): displays an empty state when the API returns no suggestions", async () => {
    // Arrange
    insights = [];

    // Act
    await renderApp();

    // Assert
    const assistant = within(screen.getByRole("article", { name: "Savings assistant" }));
    expect(assistant.getByText("No suggestions right now.")).toBeTruthy();
    expect(assistant.queryAllByRole("listitem")).toEqual([]);
  });

  it.each([
    { status: "WARNING", spent: 90.5, en: "You are close to your budget (90.5%).", tr: "Bütçenize yaklaşıyorsunuz (%90,5)." },
    { status: "EXCEEDED", spent: 105.5, en: "Budget exceeded (105.5%).", tr: "Bütçe aşıldı (%105,5)." },
  ] as const)("FE-LANG-01: localizes the dynamic $status budget message", async ({ status, spent, en, tr }) => {
    // Arrange
    budget = { amount: 100, currency: "TRY" };
    summary = { ...summary, totalMonthlyExpense: spent, budget: {
      limit: 100, spent, remaining: 100 - spent, usedPercent: spent, status,
    } };
    await renderApp();
    const warning = () => within(screen.getByTestId("budget")).getByRole("alert").textContent;
    expect(warning()).toBe(en);

    // Act
    fireEvent.click(screen.getByRole("button", { name: "TR" }));

    // Assert
    expect(warning()).toBe(tr);
    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    expect(warning()).toBe(en);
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

  it.each([
    { spent: 790, percent: 79, status: "OK", message: null, balance: "TRY 210.00 left" },
    { spent: 800, percent: 80, status: "WARNING", message: "You are close to your budget (80%).", balance: "TRY 200.00 left" },
    { spent: 1000, percent: 100, status: "WARNING", message: "You are close to your budget (100%).", balance: "TRY 0.00 left" },
    { spent: 1010, percent: 101, status: "EXCEEDED", message: "Budget exceeded (101%).", balance: "TRY 10.00 over the limit" },
  ] as const)("FE-BUD-08 (US-11): renders $spent TRY at $percent% as $status", async ({ spent, percent, status, message, balance }) => {
    budget = { amount: 1000, currency: "TRY" };
    summary = {
      ...summary, totalMonthlyExpense: spent,
      budget: { limit: 1000, spent, remaining: 1000 - spent, usedPercent: percent, status },
    };

    await renderApp();
    const card = await screen.findByTestId("budget");
    const content = within(card);
    expect([...card.classList]).toEqual(["card", "budget", status]);
    const formattedSpend = spent.toLocaleString("en-US", { minimumFractionDigits: 2 });
    expect(norm(card.textContent)).toContain(`TRY ${formattedSpend} of TRY 1,000.00`);
    expect(norm(card.textContent)).toContain(balance);
    expect(content.queryAllByRole("alert").map((alert) => alert.textContent)).toEqual(message ? [message] : []);
    const meter = content.getByRole("meter", { name: "Budget used" });
    expect(meter.getAttribute("aria-valuetext")).toBe(`${percent}%`);
    expect(meter.querySelector<HTMLElement>(".meter-fill")?.style.width).toBe(`${Math.min(percent, 100)}%`);
  });

  it("FE-BUD-07 (US-11): updates the dashboard budget after adding, editing and deleting a subscription", async () => {
    // Arrange: the mock API changes the summary only after receiving a subscription write.
    budget = { amount: 100, currency: "TRY" };
    const setBudgetSummary = (spent: number, status: NonNullable<DashboardSummary["budget"]>["status"]) => {
      summary = {
        ...summary,
        totalMonthlyExpense: spent,
        budget: { limit: 100, spent, remaining: 100 - spent, usedPercent: spent, status },
      };
    };
    setBudgetSummary(60, "OK");
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit = {}) => {
      if (url === "/subscriptions/SUB-9" && init.method === "DELETE") {
        subs = subs.filter((sub) => sub.id !== "SUB-9");
        setBudgetSummary(60, "OK");
        return new Response(null, { status: 204 });
      }
      const response = await fakeFetch(url, init);
      if (url === "/subscriptions" && init.method === "POST" && response.ok) {
        subs.push(await response.clone().json());
        setBudgetSummary(90, "WARNING");
      }
      if (url === "/subscriptions/SUB-9" && init.method === "PATCH" && response.ok) {
        setBudgetSummary(105, "EXCEEDED");
      }
      return response;
    }));
    await renderApp();
    const budgetCard = () => within(screen.getByTestId("budget"));
    expect(budgetCard().getByText(/60\.00 of .*100\.00/)).toBeTruthy();
    expect(budgetCard().queryByRole("alert")).toBeNull();

    // Act and assert: adding a subscription brings spending close to the limit.
    fireEvent.click(screen.getAllByRole("button", { name: /Add subscription/ })[0]!);
    const add = within(screen.getByRole("dialog"));
    fireEvent.change(add.getByLabelText("Service name"), { target: { value: "QA Service" } });
    fireEvent.change(add.getByLabelText("Price"), { target: { value: "30" } });
    fireEvent.change(add.getByLabelText("Next renewal date"), { target: { value: "2026-12-14" } });
    fireEvent.click(add.getByRole("button", { name: "Save" }));
    expect((await budgetCard().findByRole("alert")).textContent).toBe("You are close to your budget (90%).");

    // Act and assert: raising the price takes spending over the limit.
    go("Subscriptions");
    fireEvent.click(within(screen.getByTestId("sub-SUB-9")).getByRole("button", { name: "Edit" }));
    const edit = within(screen.getByRole("dialog"));
    fireEvent.change(edit.getByLabelText("Price"), { target: { value: "45" } });
    fireEvent.click(edit.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    go("Dashboard");
    expect(budgetCard().getByRole("alert").textContent).toBe("Budget exceeded (105%).");

    // Act and assert: removing the subscription clears the budget warning.
    go("Subscriptions");
    fireEvent.click(within(screen.getByTestId("sub-SUB-9")).getByRole("button", { name: "Delete" }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete permanently" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    go("Dashboard");
    expect(budgetCard().getByText(/60\.00 of .*100\.00/)).toBeTruthy();
    expect(budgetCard().queryByRole("alert")).toBeNull();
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
  it("FE-SIM-01 (US-12): sends multiple exclusions and leaves subscriptions unchanged", async () => {
    // Arrange
    await renderApp();
    go("Simulator");

    // Act
    fireEvent.click(screen.getByRole("switch", { name: "Spotify" }));
    fireEvent.click(screen.getByRole("switch", { name: "Apple Music" }));

    // Assert
    // Apple Music is still in its free trial on the fixture date. The full
    // scenario excludes both records, but only Spotify contributes to savings.
    await waitFor(() => expect(norm(screen.getByTestId("sim-month").textContent)).toBe("TRY 100.00"));
    const simulations = calls.filter((call) => call.url === "/dashboard/simulation");
    expect(simulations.at(-2)?.body).toEqual({ baseCurrency: "TRY", excludeIds: ["SUB-1"] });
    expect(norm(screen.getByTestId("sim-avoided").textContent)).toContain("TRY 80.00");
    expect(norm(screen.getByTestId("sim-avoided").textContent)).toContain("Apple Music: You avoided a future charge of");
    expect(calls.filter((call) => call.url === "/dashboard/simulation").at(-1))
      .toEqual({ url: "/dashboard/simulation", method: "POST", body: { baseCurrency: "TRY", excludeIds: ["SUB-1", "SUB-2"] } });
    go("Subscriptions");
    for (const sub of subs) {
      const row = within(screen.getByTestId(`sub-${sub.id}`));
      expect(row.getByRole("heading", { name: sub.name })).toBeTruthy();
      expect(row.getByText("Active")).toBeTruthy();
    }
    expect(calls.filter((call) => call.url.startsWith("/subscriptions") && call.method !== "GET")).toEqual([]);
  });

  it("FE-SIM-02 (#102): localizes the avoided charge in the trial currency", async () => {
    subs = subs.map((sub) => sub.id === "SUB-2" ? { ...sub, currency: "EUR", price: 12.5 } : sub);
    await renderApp();
    go("Simulator");
    fireEvent.click(screen.getByRole("switch", { name: "Apple Music" }));
    expect(norm((await screen.findByTestId("sim-avoided")).textContent)).toBe(
      "Apple Music: You avoided a future charge of €12.50 by canceling your free trial.",
    );
    expect(screen.queryByTestId("sim-month")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "TR" }));
    await waitFor(() => expect(norm(screen.getByTestId("sim-avoided").textContent)).toBe(
      "Apple Music: Ücretsiz denemenizi iptal ederek €12,50 tutarındaki gelecek bir ödemeden kaçındınız.",
    ));
    expect(screen.queryByTestId("sim-month")).toBeNull();
  });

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

it("FE-BUD-09 (#79, #104): keeps the actual 101% visible in TR while capping accessible and visual fill", async () => {
  summary.budget = { limit: 1000, spent: 1010, remaining: -10, usedPercent: 101, status: "EXCEEDED" };
  await renderApp();
  fireEvent.click(screen.getByRole("button", { name: "TR" }));
  const card = within(await screen.findByTestId("budget"));
  const ring = card.getByTestId("budget-ring");
  expect(ring.textContent).toBe("%101");
  expect(ring.getAttribute("data-level")).toBe("EXCEEDED");
  const meter = card.getByRole("meter", { name: "Kullanılan bütçe" });
  expect(meter.getAttribute("aria-valuenow")).toBe("100");
  expect(meter.getAttribute("aria-valuetext")).toBe("101%");
  expect((meter.querySelector(".meter-fill") as HTMLElement).style.width).toBe("100%");
  expect(card.getByRole("alert").textContent).toBe("Bütçe aşıldı (%101).");
});

it("FE-GROUP-01 (#66): refreshes grouped membership after create, edit, move and delete", async () => {
  vi.mocked(fetch).mockImplementation((input, init) => {
    const url = String(input);
    const method = init?.method;
    if ((method === "POST" && url === "/subscriptions") ||
        (method === "PATCH" && url === "/subscriptions/SUB-9")) {
      return fakeFetch(url, init).then(async (response) => {
        const payload = JSON.parse(String(init?.body)) as Partial<Subscription>;
        const item = { ...subs[0]!, ...payload, id: "SUB-9", trialEndsAt: undefined };
        subs = [...subs.filter((sub) => sub.id !== item.id), item];
        return response;
      });
    }
    if (method === "DELETE" && url === "/subscriptions/SUB-9") {
      calls.push({ url, method });
      subs = subs.filter(({ id }) => id !== "SUB-9");
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    return fakeFetch(url, init);
  });
  await renderApp();
  go("Subscriptions");
  const toggle = screen.getByRole("button", { name: "Group by category" });
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(toggle);
  const grouped = () => screen.getByTestId("grouped-list");
  const group = (name: string) => within(grouped()).getByRole("region", { name });
  expect(within(group("Music (2)")).getAllByRole("article")).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "+ Add subscription" }));
  let dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("Service name"), { target: { value: "QA new" } });
  fireEvent.change(dialog.getByLabelText("Price"), { target: { value: "20" } });
  fireEvent.change(dialog.getByLabelText("Next renewal date"), { target: { value: "2026-12-14" } });
  fireEvent.click(dialog.getByRole("button", { name: "Save" }));
  const other = await within(grouped()).findByRole("region", { name: "Other (1)" });
  fireEvent.click(within(other).getByRole("button", { name: "Edit" }));
  dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("Service name"), { target: { value: "QA moved" } });
  fireEvent.change(dialog.getByLabelText("Category"), { target: { value: "MUSIC" } });
  fireEvent.click(dialog.getByRole("button", { name: "Save" }));
  const music = await within(grouped()).findByRole("region", { name: "Music (3)" });
  expect(within(grouped()).queryByRole("region", { name: "Other (1)" })).toBeNull();
  expect(within(music).getAllByRole("heading", { name: "QA moved" })).toHaveLength(1);
  fireEvent.click(within(screen.getByTestId("sub-SUB-9")).getByRole("button", { name: "Delete" }));
  fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete permanently" }));
  await waitFor(() => expect(within(group("Music (2)")).getAllByRole("article")).toHaveLength(2));
  expect(screen.queryByTestId("sub-SUB-9")).toBeNull();
  fireEvent.click(toggle);
  expect(screen.queryByTestId("grouped-list")).toBeNull();
});

describe("form: popular services, category and free trial (features 2 and 8)", () => {
  it("FE-CATADD-02 (US-14): searches the catalog and waits for manual details and Save before posting", async () => {
    await renderApp();
    fireEvent.click(screen.getByRole("button", { name: "+ Add subscription" }));
    const dialog = within(screen.getByRole("dialog"));
    const search = dialog.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "Microsoft" } });
    expect(dialog.queryByRole("button", { name: "Netflix" })).toBeNull();
    const service = dialog.getByRole("button", { name: "Microsoft 365" });
    fireEvent.click(service);
    expect(service.getAttribute("aria-pressed")).toBe("true");

    const price = dialog.getByLabelText("Price") as HTMLInputElement;
    const date = dialog.getByLabelText("Next renewal date") as HTMLInputElement;
    expect(price.value).toBe("");
    expect(date.value).toBe("");
    const writes = () => calls.filter(({ method, url }) => method === "POST" && url === "/subscriptions");
    const save = dialog.getByRole("button", { name: "Save" });
    expect(writes()).toHaveLength(0);
    fireEvent.click(save);
    expect(writes()).toHaveLength(0);
    fireEvent.change(price, { target: { value: "25.50" } });
    fireEvent.change(date, { target: { value: "2026-12-14" } });
    expect(writes()).toHaveLength(0);
    fireEvent.click(save);
    await waitFor(() => expect(writes()).toEqual([{
      method: "POST", url: "/subscriptions", body: {
        name: "Microsoft 365", category: "SOFTWARE", currency: "TRY", billingCycle: "YEARLY",
        price: 25.5, renewalDate: "2026-12-14T00:00:00Z",
      },
    }]));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("FE-CATADD-01 (US-14): submits user overrides after selecting a catalogue service", async () => {
    // Arrange
    await renderApp();
    fireEvent.click(screen.getAllByRole("button", { name: /Add subscription/ })[0]!);
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByRole("searchbox", { name: "Search services" }), { target: { value: "chatgpt" } });
    fireEvent.click(dialog.getByRole("button", { name: /ChatGPT Plus/ }));

    // Act
    fireEvent.change(dialog.getByLabelText("Service name"), { target: { value: "QA ChatGPT Plan" } });
    fireEvent.change(dialog.getByLabelText("Category"), { target: { value: "EDUCATION" } });
    fireEvent.change(dialog.getByLabelText("Currency"), { target: { value: "EUR" } });
    fireEvent.change(dialog.getByLabelText("Billing cycle"), { target: { value: "YEARLY" } });
    fireEvent.change(dialog.getByLabelText("Price"), { target: { value: "120" } });
    fireEvent.change(dialog.getByLabelText("Next renewal date"), { target: { value: "2026-12-14" } });
    fireEvent.click(dialog.getByRole("button", { name: "Save" }));

    // Assert
    expect(await screen.findByText("Subscription added.")).toBeTruthy();
    expect(calls.filter((call) => call.url === "/subscriptions" && call.method === "POST")).toEqual([
      { url: "/subscriptions", method: "POST", body: {
        name: "QA ChatGPT Plan", category: "EDUCATION", currency: "EUR", billingCycle: "YEARLY",
        price: 120, renewalDate: "2026-12-14T00:00:00Z",
      } },
    ]);
  });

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

  it("FE-TRIAL-01 (US-08): updates the trial badge and reminder after editing, then removes both", async () => {
    // Arrange
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit = {}) => {
      const response = await fakeFetch(url, init);
      if (url !== "/subscriptions/SUB-2" || init.method !== "PATCH" || !response.ok) return response;

      const { trialEndsAt }: { trialEndsAt: string | null } = JSON.parse(String(init.body));
      subs = subs.map((sub) => sub.id === "SUB-2" ? { ...sub, trialEndsAt: trialEndsAt ?? undefined } : sub);
      return Response.json(subs.find((sub) => sub.id === "SUB-2"));
    }));
    await renderApp();
    const reminderRows = () => within(screen.getByRole("article", { name: "Upcoming payments" })).getAllByRole("listitem");
    const trialReminders = () => reminderRows().filter((row) => row.textContent?.includes("Free trial ends"));
    expect(trialReminders().map((row) => row.textContent)).toEqual([expect.stringContaining("Dec 5, 2026")]);
    go("Subscriptions");
    const subscription = () => within(screen.getByTestId("sub-SUB-2"));
    const openEdit = () => {
      fireEvent.click(subscription().getByRole("button", { name: "Edit" }));
      return within(screen.getByRole("dialog"));
    };
    const edit = openEdit();

    // Act and assert: move the trial end to tomorrow.
    fireEvent.change(edit.getByLabelText("Trial ends on"), { target: { value: "2026-12-01" } });
    fireEvent.click(edit.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(subscription().getByText("Trial ends tomorrow")).toBeTruthy();
    go("Dashboard");
    expect(trialReminders()).toHaveLength(1);
    const reminder = within(trialReminders()[0]!);
    expect(reminder.getByText("Apple Music")).toBeTruthy();
    expect(reminder.getByText("Tomorrow")).toBeTruthy();
    expect(reminder.getByText(/Dec 1, 2026.*Free trial ends/)).toBeTruthy();

    // Act and assert: remove the trial while keeping the subscription and its payment reminder.
    go("Subscriptions");
    const removeTrial = openEdit();
    fireEvent.click(removeTrial.getByLabelText("This is a free trial"));
    fireEvent.click(removeTrial.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(subscription().getByRole("heading", { name: "Apple Music" })).toBeTruthy();
    expect(subscription().queryByText(/Trial ends|Trial:/)).toBeNull();
    go("Dashboard");
    expect(trialReminders()).toEqual([]);
    expect(reminderRows().some((row) => within(row).queryByText("Apple Music"))).toBe(true);
  });

  it.each([
    { age: "today", trialEndsAt: "2026-11-30T00:00:00Z", badge: "Trial ends today" },
    { age: "past", trialEndsAt: "2026-11-29T00:00:00Z", badge: undefined },
  ])("FE-TRIAL-01: displays the supported trial behavior for $age", async ({ trialEndsAt, badge }) => {
    // Arrange
    subs = subs.map((sub) => sub.id === "SUB-2" ? { ...sub, trialEndsAt } : sub);

    // Act
    await renderApp();

    // Assert
    const upcoming = within(screen.getByRole("article", { name: "Upcoming payments" }));
    const trialRows = upcoming.getAllByRole("listitem").filter((row) => row.textContent?.includes("Free trial ends"));
    expect(trialRows.map((row) => row.textContent))
      .toEqual(badge ? [expect.stringMatching(/^Today.*Apple Music.*Nov 30, 2026.*Free trial ends/)] : []);
    go("Subscriptions");
    const row = within(screen.getByTestId("sub-SUB-2"));
    expect(row.getByRole("heading", { name: "Apple Music" })).toBeTruthy();
    expect(row.queryAllByText(/Trial ends|Trial:/).map((element) => element.textContent)).toEqual(badge ? [badge] : []);
  });
});
