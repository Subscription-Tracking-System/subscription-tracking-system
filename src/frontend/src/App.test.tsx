// @vitest-environment jsdom
import { signIn } from "./lib/session";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { v05Route } from "./test/fakeApi";
import { App } from "./App";
import { I18nProvider } from "./i18n";
import type { DashboardSummary, Subscription } from "./api/types";

const subs: Subscription[] = [
  { id: "SUB-1", name: "Netflix", price: 15.99, currency: "USD", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z", status: "ACTIVE", category: "VIDEO" },
  { id: "SUB-2", name: "Annual Cloud Plan", price: 1200, currency: "TRY", billingCycle: "YEARLY", renewalDate: "2027-01-15T00:00:00Z", status: "ACTIVE", category: "VIDEO" },
];
const summary: DashboardSummary = { totalMonthlyExpense: 899.5, baseCurrency: "TRY", activeSubscriptionsCount: 2 };
const norm = (s: string | null) => (s ?? "").replace(/ /g, " ");

let calls: { url: string; method: string; headers: Record<string, string>; body?: unknown }[];
let postResponse: { status: number; body: unknown };

function fakeFetch(url: string, init: RequestInit = {}) {
  const method = init.method ?? "GET";
  calls.push({ url, method, headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(init.body as string) : undefined });
  const json = (status: number, body: unknown) => Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status }));
  const extra = v05Route(url, init);
  if (extra) return extra;
  if (url.startsWith("/dashboard/summary")) return json(200, summary);
  if (url === "/subscriptions" && method === "GET") return json(200, subs);
  if (url === "/subscriptions" && method === "POST") return json(postResponse.status, postResponse.body);
  return json(404, { type: "about:blank", title: "Not Found", status: 404, code: "SUBSCRIPTION_NOT_FOUND", detail: "x" });
}

beforeEach(() => {
  calls = [];
  postResponse = { status: 201, body: { ...subs[0], id: "SUB-3" } };
  localStorage.clear();
  signIn({ token: "test-token-user-1", email: null });
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const renderApp = () => render(<I18nProvider><App /></I18nProvider>);

describe("dashboard (US-03, US-06)", () => {
  it("shows the API total in the selected base currency and sends Bearer + Accept-Language", async () => {
    renderApp();
    await waitFor(() => expect(norm(screen.getByTestId("total").textContent)).toBe("TRY 899.50"));
    expect(screen.getByTestId("active-count").textContent).toBe("2");
    expect(calls[0]!.headers.Authorization).toMatch(/^Bearer /);
    expect(calls[0]!.headers["Accept-Language"]).toBe("en-US");
    expect(calls.some((c) => c.url === "/dashboard/summary?baseCurrency=TRY")).toBe(true);
  });

  it("requests the summary again with the new base currency and remembers it", async () => {
    renderApp();
    await screen.findByTestId("total");
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "EUR" } });
    await waitFor(() => expect(calls.some((c) => c.url === "/dashboard/summary?baseCurrency=EUR")).toBe(true));
    expect(localStorage.getItem("sts.base")).toBe("EUR");
  });
});

describe("language switching (US-01)", () => {
  it("re-renders in Turkish without a reload, persists the choice and sends tr-TR", async () => {
    renderApp();
    await screen.findByTestId("total");
    fireEvent.click(screen.getByText("TR"));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Panel");
    expect(norm(screen.getByTestId("total").textContent)).toBe("₺899,50");
    expect(localStorage.getItem("sts.lang")).toBe("tr-TR");
    expect(document.documentElement.lang).toBe("tr");
    await waitFor(() => expect(calls.some((c) => c.headers["Accept-Language"] === "tr-TR")).toBe(true));
  });

  it("starts in the saved language", async () => {
    localStorage.setItem("sts.lang", "tr-TR");
    renderApp();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Panel");
    await screen.findByTestId("total");
  });
});

describe("add subscription form (US-02)", () => {
  async function openForm() {
    renderApp();
    await screen.findByTestId("total");
    fireEvent.click(screen.getByText(/Add subscription/));
    return screen.getByRole("dialog");
  }

  it("blocks an invalid submit with localized inline errors and sends nothing", async () => {
    const dialog = await openForm();
    fireEvent.change(within(dialog).getByLabelText("Price"), { target: { value: "-5" } });
    fireEvent.click(within(dialog).getByText("Save"));
    expect(within(dialog).getByText("Enter a service name.")).not.toBeNull();
    expect(within(dialog).getByText("Price must be zero or a positive number.")).not.toBeNull();
    expect(within(dialog).getByText("Choose a renewal date.")).not.toBeNull();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("posts numeric price + UTC date, then refetches list and summary", async () => {
    const dialog = await openForm();
    fireEvent.change(within(dialog).getByLabelText("Service name"), { target: { value: " Spotify " } });
    fireEvent.change(within(dialog).getByLabelText("Price"), { target: { value: "9,99" } });
    fireEvent.change(within(dialog).getByLabelText("Next renewal date"), { target: { value: "2026-12-24" } });
    const before = calls.length;
    fireEvent.click(within(dialog).getByText("Save"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const post = calls.find((c) => c.method === "POST")!;
    expect(post.body).toEqual({ name: "Spotify", price: 9.99, currency: "USD", billingCycle: "MONTHLY", renewalDate: "2026-12-24T00:00:00Z", category: "OTHER" });
    await waitFor(() => expect(calls.slice(before).filter((c) => c.method === "GET").length).toBeGreaterThanOrEqual(2));
  });

  it("shows the API's localized 409 detail under the name field and keeps the values", async () => {
    postResponse = { status: 409, body: { type: "about:blank", title: "Conflict", status: 409, code: "DUPLICATE_SUBSCRIPTION", detail: "A subscription with this name already exists for this user." } };
    const dialog = await openForm();
    fireEvent.change(within(dialog).getByLabelText("Service name"), { target: { value: "netflix" } });
    fireEvent.change(within(dialog).getByLabelText("Price"), { target: { value: "5" } });
    fireEvent.change(within(dialog).getByLabelText("Next renewal date"), { target: { value: "2026-12-24" } });
    fireEvent.click(within(dialog).getByText("Save"));
    await waitFor(() => expect(within(dialog).getByText(/already exists/)).not.toBeNull());
    expect((within(dialog).getByLabelText("Service name") as HTMLInputElement).value).toBe("netflix");
  });

  it("closes with Escape", async () => {
    await openForm();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("edit and delete (US-05)", () => {
  async function toList() {
    renderApp();
    await screen.findByTestId("total");
    fireEvent.click(screen.getAllByText("Subscriptions")[0]!.closest("button")!);
  }

  it("refuses to save an edit with nothing changed (PATCH needs at least one field)", async () => {
    await toList();
    fireEvent.click(within(screen.getByTestId("sub-SUB-1")).getByText("Edit"));
    fireEvent.click(within(screen.getByRole("dialog")).getByText("Save"));
    expect(within(screen.getByRole("dialog")).getByText("Change at least one field to save.")).not.toBeNull();
    expect(calls.some((c) => c.method === "PATCH")).toBe(false);
  });

  it("delete confirmation offers 'mark as cancelled' and closes with Escape", async () => {
    await toList();
    fireEvent.click(within(screen.getByTestId("sub-SUB-1")).getByText("Delete"));
    const dlg = screen.getByRole("alertdialog");
    expect(within(dlg).getByText("Mark as cancelled")).not.toBeNull();
    expect(within(dlg).getByText("Delete permanently")).not.toBeNull();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(calls.some((c) => c.method === "DELETE")).toBe(false);
  });
});
