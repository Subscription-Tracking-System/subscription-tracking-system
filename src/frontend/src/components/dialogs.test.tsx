// @vitest-environment jsdom
// Regression tests for the Sprint 2 QA findings on the subscription dialogs:
// #53 language switch keeps form input, #54 focus stays in the open dialog, #55 Escape returns focus.
import { signIn } from "../lib/session";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { v05Route } from "../test/fakeApi";
import { App } from "../App";
import type { DashboardSummary, Subscription } from "../api/types";
import { I18nProvider } from "../i18n";

let subs: Subscription[];
const summary: DashboardSummary = { totalMonthlyExpense: 799.5, baseCurrency: "TRY", activeSubscriptionsCount: 1 };
let deleteStatus: number;

function fakeFetch(url: string, init: RequestInit = {}) {
  const method = init.method ?? "GET";
  const json = (status: number, body?: unknown) =>
    Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status }));
  const extra = v05Route(url, init);
  if (extra) return extra;
  if (url.startsWith("/dashboard/summary")) return json(200, summary);
  if (url === "/subscriptions" && method === "GET") return json(200, subs);
  if (method === "DELETE") {
    if (deleteStatus === 204) subs = subs.filter((s) => !url.endsWith(s.id));
    return deleteStatus === 204
      ? json(204)
      : json(deleteStatus, { type: "about:blank", title: "Not Found", status: 404, code: "SUBSCRIPTION_NOT_FOUND", detail: "The requested subscription was not found." });
  }
  return json(500, { type: "about:blank", title: "Internal Server Error", status: 500, code: "INTERNAL_ERROR" });
}

beforeEach(() => {
  subs = [{ id: "SUB-1", name: "Netflix", price: 15.99, currency: "USD", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z", status: "ACTIVE", category: "VIDEO" }];
  deleteStatus = 204;
  localStorage.clear();
  signIn({ token: "test-token-user-1", email: null });
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

async function openAdd() {
  render(<I18nProvider><App /></I18nProvider>);
  await screen.findByTestId("total");
  const trigger = screen.getAllByRole("button", { name: /Add subscription/ })[0]!;
  trigger.focus();
  fireEvent.click(trigger);
  return { trigger, dialog: screen.getByRole("dialog") };
}

async function openList() {
  render(<I18nProvider><App /></I18nProvider>);
  await screen.findByTestId("total");
  fireEvent.click(within(screen.getByRole("navigation")).getByText("Subscriptions"));
  return screen.getByTestId("sub-SUB-1");
}

const value = (dialog: HTMLElement, label: string | RegExp) => (within(dialog).getByLabelText(label) as HTMLInputElement).value;

describe("#53 switching the language keeps the entered form data", () => {
  it("keeps name and price when TR is chosen inside the open form", async () => {
    const { dialog } = await openAdd();
    fireEvent.change(within(dialog).getByLabelText("Service name"), { target: { value: "QA Spotify" } });
    fireEvent.change(within(dialog).getByLabelText("Price"), { target: { value: "99.99" } });
    fireEvent.click(within(within(dialog).getByRole("group", { name: "Language" })).getByText("TR"));

    expect(within(dialog).getByRole("heading", { level: 2 }).textContent).toBe("Abonelik ekle");
    expect(value(dialog, "Hizmet adı")).toBe("QA Spotify");
    expect(value(dialog, "Fiyat")).toBe("99.99");
    expect(localStorage.getItem("sts.lang")).toBe("tr-TR");
  });

  it("translates validation messages that are already shown", async () => {
    const { dialog } = await openAdd();
    fireEvent.click(within(dialog).getByText("Save"));
    expect(within(dialog).getByText("Enter a service name.")).not.toBeNull();
    fireEvent.click(within(within(dialog).getByRole("group", { name: "Language" })).getByText("TR"));
    expect(within(dialog).queryByText("Enter a service name.")).toBeNull();
    expect(within(dialog).getByText("Hizmet adını girin.")).not.toBeNull();
  });

  it("does not throw away typed input when the backdrop is clicked", async () => {
    const { dialog } = await openAdd();
    fireEvent.change(within(dialog).getByLabelText("Service name"), { target: { value: "Spotify" } });
    fireEvent.mouseDown(dialog.parentElement!);
    expect(screen.getByRole("dialog")).toBe(dialog);
    expect(value(dialog, "Service name")).toBe("Spotify");
  });

  it("closes an untouched form when the backdrop is clicked", async () => {
    const { dialog } = await openAdd();
    fireEvent.mouseDown(dialog.parentElement!);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("#54 keyboard focus stays inside the open dialog", () => {
  it("makes the page behind the dialog inert and hidden from assistive technology", async () => {
    await openAdd();
    const header = document.querySelector("header")!;
    const main = document.querySelector("main")!;
    for (const el of [header, main]) {
      expect(el.hasAttribute("inert")).toBe(true);
      expect(el.getAttribute("aria-hidden")).toBe("true");
    }
    fireEvent.keyDown(document, { key: "Escape" });
    for (const el of [header, main]) {
      expect(el.hasAttribute("inert")).toBe(false);
      expect(el.hasAttribute("aria-hidden")).toBe(false);
    }
  });

  it("moves Tab from the last control (Save) to the first, and Shift+Tab back", async () => {
    const { dialog } = await openAdd();
    const save = within(dialog).getByText("Save");
    const first = within(dialog).getByText("TR");
    save.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(save);
  });

  it("pulls focus back into the dialog if it is somewhere else", async () => {
    const { dialog } = await openAdd();
    (document.activeElement as HTMLElement).blur();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it("starts with focus on the service name field", async () => {
    const { dialog } = await openAdd();
    expect(document.activeElement).toBe(within(dialog).getByLabelText("Service name"));
  });

  it("traps focus in the delete confirmation too, starting on 'Keep subscription'", async () => {
    const row = await openList();
    fireEvent.click(within(row).getByText("Delete"));
    const dlg = screen.getByRole("alertdialog");
    const keep = within(dlg).getByText("Keep subscription");
    expect(document.activeElement).toBe(keep);
    within(dlg).getByText("Delete permanently").focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(keep);
  });
});

describe("#55 closing a dialog returns focus to the control that opened it", () => {
  it("Escape closes the form and focuses 'Add subscription' again", async () => {
    const { trigger } = await openAdd();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("Cancel also returns focus to the trigger", async () => {
    const { trigger, dialog } = await openAdd();
    fireEvent.click(within(dialog).getByText("Cancel"));
    expect(document.activeElement).toBe(trigger);
  });

  it("Escape on the delete confirmation returns focus to that row's Delete button", async () => {
    const row = await openList();
    const del = within(row).getByText("Delete");
    del.focus();
    fireEvent.click(del);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(del);
  });

  it("after a deletion the row is gone, so focus moves to the page heading", async () => {
    const row = await openList();
    const del = within(row).getByText("Delete");
    del.focus();
    fireEvent.click(del);
    fireEvent.click(within(screen.getByRole("alertdialog")).getByText("Delete permanently"));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
    expect(screen.getByRole("status").textContent).toBe("Subscription deleted.");
  });
});

describe("failed writes", () => {
  it("keeps the error banner visible after the list is refreshed", async () => {
    deleteStatus = 404;
    const row = await openList();
    fireEvent.click(within(row).getByText("Delete"));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByText("Delete permanently"));
    const banner = await screen.findByRole("alert");
    expect(banner.textContent).toContain("The requested subscription was not found.");
  });
});

describe("keyboard focus after a status change in the list", () => {
  it("stays in the same row when the pressed button is replaced (Pause -> Resume)", async () => {
    vi.stubGlobal("fetch", vi.fn((url: string, init: RequestInit = {}) => {
      const json = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }));
      if (init.method === "PATCH") { subs = subs.map((s) => ({ ...s, status: "PAUSED" as const })); return json(200, subs[0]); }
      return v05Route(url, init) ?? (url.startsWith("/dashboard") ? json(200, summary) : json(200, subs));
    }));
    const row = await openList();
    const pause = within(row).getByText("Pause");
    pause.focus();
    fireEvent.click(pause);
    await waitFor(() => expect(within(screen.getByTestId("sub-SUB-1")).queryByText("Resume")).not.toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(within(screen.getByTestId("sub-SUB-1")).getByText("Edit")));
  });
});
