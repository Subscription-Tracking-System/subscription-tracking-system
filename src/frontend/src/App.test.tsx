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
let subscriptionRows: Subscription[];

function fakeFetch(url: string, init: RequestInit = {}) {
  const method = init.method ?? "GET";
  calls.push({ url, method, headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(init.body as string) : undefined });
  const json = (status: number, body: unknown) => Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status }));
  const extra = v05Route(url, init);
  if (extra) return extra;
  if (url.startsWith("/dashboard/summary")) return json(200, summary);
  if (url === "/subscriptions" && method === "GET") return json(200, subscriptionRows);
  if (url === "/subscriptions" && method === "POST") return json(postResponse.status, postResponse.body);
  const target = subscriptionRows.find((sub) => url === `/subscriptions/${sub.id}`);
  if (target && method === "PATCH") {
    const updated = { ...target, ...JSON.parse(String(init.body)) };
    subscriptionRows = subscriptionRows.map((sub) => sub.id === target.id ? updated : sub);
    return json(200, updated);
  }
  if (target && method === "DELETE") {
    subscriptionRows = subscriptionRows.filter((sub) => sub.id !== target.id);
    return json(204, undefined);
  }
  return json(404, { type: "about:blank", title: "Not Found", status: 404, code: "SUBSCRIPTION_NOT_FOUND", detail: "x" });
}

beforeEach(() => {
  calls = [];
  subscriptionRows = [...subs];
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

  it("FE-DASH-01 / FE-CUR-01 (US-03, US-06): displays EUR independently of the selected language", async () => {
    // Arrange
    vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => {
      if (url === "/dashboard/summary?baseCurrency=EUR") {
        return Promise.resolve(Response.json({ ...summary, baseCurrency: "EUR", totalMonthlyExpense: 1234.56 }));
      }
      return fakeFetch(url, init);
    }));
    renderApp();
    await screen.findByTestId("total");

    // Act
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "EUR" } });

    // Assert
    await waitFor(() => expect(screen.getByTestId("total").textContent).toBe("€1,234.56"));

    // Act and assert: changing language keeps EUR but changes its display format.
    fireEvent.click(screen.getByRole("button", { name: "TR" }));
    await waitFor(() => expect(norm(screen.getByTestId("total").textContent)).toBe("€1.234,56"));
    const currency = screen.getByRole<HTMLSelectElement>("combobox");
    expect(currency.value).toBe("EUR");
    expect(localStorage.getItem("sts.base")).toBe("EUR");
    await waitFor(() => expect(calls.some((call) => call.headers["Accept-Language"] === "tr-TR")).toBe(true));

    // Act and assert: changing currency keeps the Turkish preference.
    fireEvent.change(currency, { target: { value: "TRY" } });
    await waitFor(() => expect(norm(screen.getByTestId("total").textContent)).toBe("₺899,50"));
    expect(localStorage.getItem("sts.lang")).toBe("tr-TR");
    expect(document.documentElement.lang).toBe("tr");
  });

  it("FE-DASH-01 (US-03): offers to add the first subscription when the dashboard is empty", async () => {
    // Arrange
    vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => {
      if (url === "/subscriptions") return Promise.resolve(Response.json([]));
      if (url.startsWith("/dashboard/summary")) {
        return Promise.resolve(Response.json({ ...summary, totalMonthlyExpense: 0, activeSubscriptionsCount: 0 }));
      }
      return fakeFetch(url, init);
    }));

    // Act
    renderApp();

    // Assert
    const heading = await screen.findByRole("heading", { name: "No subscriptions yet" });
    const emptyState = within(heading.parentElement!);
    expect(emptyState.getByText("Add your first subscription to see your monthly total.")).toBeTruthy();
    expect(emptyState.getByRole("button", { name: /Add subscription/ })).toBeTruthy();
    expect(screen.queryByTestId("total")).toBeNull();
  });

  it("FE-DASH-02: retries the failed dashboard request and displays the recovered summary", async () => {
    // Arrange
    let summaryRequests = 0;
    vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => {
      if (url.startsWith("/dashboard/summary") && ++summaryRequests === 1) {
        return Promise.reject(new TypeError("Failed to fetch"));
      }
      return fakeFetch(url, init);
    }));

    // Act and assert: the initial load fails.
    renderApp();
    expect(screen.getByRole("status").getAttribute("aria-busy")).toBe("true");
    const alert = within(await screen.findByRole("alert"));
    expect(alert.getByText("Connection problem")).toBeTruthy();
    expect(alert.getByText("Could not reach the server. Check your connection and try again.")).toBeTruthy();
    expect(screen.queryByTestId("total")).toBeNull();

    // Act and assert: Retry replaces the error with the recovered dashboard.
    fireEvent.click(alert.getByRole("button", { name: "Retry" }));
    expect(norm((await screen.findByTestId("total")).textContent)).toBe("TRY 899.50");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(summaryRequests).toBe(2);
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

  it("FE-VAL-01 (NFR-USA-04): focuses the first invalid field without sending a write", async () => {
    // Arrange
    const dialog = within(await openForm());
    const price = dialog.getByLabelText("Price");
    const save = dialog.getByRole("button", { name: "Save" });
    fireEvent.change(dialog.getByLabelText("Service name"), { target: { value: "QA Service" } });
    fireEvent.change(price, { target: { value: "abc" } });
    save.focus();
    const beforeSubmit = calls.length;

    // Act
    fireEvent.click(save);

    // Assert
    expect(price.getAttribute("aria-invalid")).toBe("true");
    expect(dialog.getByLabelText("Next renewal date").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(price);
    expect(calls.slice(beforeSubmit)).toEqual([]);
  });

  it("FE-LANG-01: translates visible price and renewal-date validation messages both ways", async () => {
    // Arrange
    const dialog = within(await openForm());
    fireEvent.change(dialog.getByLabelText("Service name"), { target: { value: "QA Service" } });
    fireEvent.change(dialog.getByLabelText("Price"), { target: { value: "abc" } });

    // Act and assert: submit in English, then translate the existing errors to Turkish.
    fireEvent.click(dialog.getByRole("button", { name: "Save" }));
    expect(dialog.getByText("Price must be zero or a positive number.")).toBeTruthy();
    expect(dialog.getByText("Choose a renewal date.")).toBeTruthy();
    fireEvent.click(dialog.getByRole("button", { name: "TR" }));
    expect(dialog.getByText("Fiyat sıfır veya pozitif bir sayı olmalıdır.")).toBeTruthy();
    expect(dialog.getByText("Bir yenileme tarihi seçin.")).toBeTruthy();

    // Act and assert: switch back without submitting again.
    fireEvent.click(dialog.getByRole("button", { name: "EN" }));
    expect(dialog.getByText("Price must be zero or a positive number.")).toBeTruthy();
    expect(dialog.getByText("Choose a renewal date.")).toBeTruthy();
    expect(dialog.queryByText("Bir yenileme tarihi seçin.")).toBeNull();
  });

  it.each([
    { status: 400, code: "INVALID_INPUT", detail: "Price must be at most 100.", correctedName: "QA Service", correctedPrice: "100" },
    { status: 409, code: "DUPLICATE_SUBSCRIPTION", detail: "A subscription with this name already exists for this user.", correctedName: "QA Service Plus", correctedPrice: "125" },
  ])("FE-VAL-02: preserves form inputs and saves after correcting HTTP $status", async ({
    status, code, detail, correctedName, correctedPrice,
  }) => {
    // Arrange
    const rejected = { status, body: { type: "about:blank", title: "Rejected", status, code, detail } };
    postResponse = rejected;
    const dialog = within(await openForm());
    const name = dialog.getByLabelText<HTMLInputElement>("Service name");
    const price = dialog.getByLabelText<HTMLInputElement>("Price");
    const date = dialog.getByLabelText<HTMLInputElement>("Next renewal date");
    const currency = dialog.getByLabelText<HTMLSelectElement>("Currency");
    const category = dialog.getByLabelText<HTMLSelectElement>("Category");
    const save = dialog.getByRole<HTMLButtonElement>("button", { name: "Save" });
    fireEvent.change(name, { target: { value: "QA Service" } });
    fireEvent.change(price, { target: { value: "125" } });
    fireEvent.change(date, { target: { value: "2026-12-24" } });
    fireEvent.change(currency, { target: { value: "EUR" } });
    fireEvent.change(category, { target: { value: "SOFTWARE" } });

    // Act and assert: the server rejects the first submission.
    fireEvent.click(save);
    expect((await dialog.findByText(detail)).id).toBe(status === 409 ? "err-name" : "err-form");
    expect([name.value, price.value, date.value, currency.value, category.value])
      .toEqual(["QA Service", "125", "2026-12-24", "EUR", "SOFTWARE"]);
    expect(save.disabled).toBe(false);

    // Act: correct the rejected input and submit again.
    postResponse = { status: 201, body: { ...subs[0], id: "SUB-3", name: correctedName, price: Number(correctedPrice) } };
    fireEvent.change(status === 400 ? price : name, {
      target: { value: status === 400 ? correctedPrice : correctedName },
    });
    fireEvent.click(save);

    // Assert
    expect(await screen.findByText("Subscription added.")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    const writes = calls.filter((call) => call.url === "/subscriptions" && call.method === "POST");
    expect(writes.map((call) => call.body)).toEqual([
      { name: "QA Service", price: 125, currency: "EUR", renewalDate: "2026-12-24T00:00:00Z", category: "SOFTWARE", billingCycle: "MONTHLY" },
      { name: correctedName, price: Number(correctedPrice), currency: "EUR", renewalDate: "2026-12-24T00:00:00Z", category: "SOFTWARE", billingCycle: "MONTHLY" },
    ]);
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

  it("FE-CRUD-01 (US-02, US-05): refreshes the list and dashboard after an edit and a deletion", async () => {
    // Arrange
    await toList();
    const row = () => screen.getByTestId("sub-SUB-1");
    const expectRefreshAfter = (since: number, method: "PATCH" | "DELETE") => {
      const requests = calls.slice(since);
      const write = requests.findIndex((call) => call.url === "/subscriptions/SUB-1" && call.method === method);
      expect(write).toBeGreaterThanOrEqual(0);
      expect(requests.slice(write + 1).filter((call) => call.method === "GET").map((call) => call.url))
        .toEqual(expect.arrayContaining(["/subscriptions", "/dashboard/summary?baseCurrency=TRY"]));
    };

    // Act and assert: edit the subscription and verify the refreshed list row.
    fireEvent.click(within(row()).getByRole("button", { name: "Edit" }));
    const edit = within(screen.getByRole("dialog"));
    fireEvent.change(edit.getByLabelText("Service name"), { target: { value: "Netflix Premium" } });
    const beforeEdit = calls.length;
    fireEvent.click(edit.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(within(row()).getByRole("heading", { name: "Netflix Premium" })).toBeTruthy());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expectRefreshAfter(beforeEdit, "PATCH");

    // Act and assert: delete the same subscription and verify it is absent.
    fireEvent.click(within(row()).getByRole("button", { name: "Delete" }));
    const beforeDelete = calls.length;
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete permanently" }));
    await waitFor(() => expect(screen.queryByTestId("sub-SUB-1")).toBeNull());
    expectRefreshAfter(beforeDelete, "DELETE");
  });

  it("FE-CRUD-02: marks a subscription as cancelled and keeps it in the list", async () => {
    // Arrange
    await toList();
    const row = within(screen.getByTestId("sub-SUB-1"));
    fireEvent.click(row.getByRole("button", { name: "Delete" }));
    const confirm = within(screen.getByRole("alertdialog"));

    // Act
    fireEvent.click(confirm.getByRole("button", { name: "Mark as cancelled" }));

    // Assert
    expect(await row.findByText("Cancelled")).toBeTruthy();
    expect(row.getByRole("heading", { name: "Netflix" })).toBeTruthy();
    expect(calls.filter((call) => call.method === "PATCH")).toEqual([
      expect.objectContaining({ url: "/subscriptions/SUB-1", body: { status: "CANCELLED" } }),
    ]);
    expect(calls.some((call) => call.method === "DELETE")).toBe(false);
  });
});
