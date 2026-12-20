// @vitest-environment jsdom
// #183 (Pelin, P3): axe-core flagged `form[role="dialog"]` in Reminders ("ARIA role dialog is not allowed for given
// element"). The same pattern was used by the budget and subscription dialogs. The dialog role now sits on a <div>,
// and the <form> is inside it, so the modal keeps its name and modal semantics and the form keeps native submission.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n";
import { signIn } from "../lib/session";
import { BudgetDialog } from "./BudgetDialog";
import { NotificationsDialog } from "./NotificationsDialog";
import { SubscriptionForm } from "./SubscriptionForm";

beforeEach(() => {
  localStorage.clear();
  signIn({ token: "test-token-user-1", email: null });
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ email: null, emailEnabled: false, daysBefore: [1, 3, 7], locale: "en-US" }), { status: 200 })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

/** The dialog element must be one that allows role="dialog" (not a form), named and modal, with one form inside. */
function expectValidDialog(dialog: HTMLElement, name: string) {
  expect(dialog.tagName).toBe("DIV");
  expect(dialog.getAttribute("aria-modal")).toBe("true");
  const labelledBy = dialog.getAttribute("aria-labelledby");
  expect(labelledBy && document.getElementById(labelledBy)?.textContent).toBe(name);
  expect(dialog.querySelectorAll("form")).toHaveLength(1);
  expect(document.querySelector('form[role="dialog"]')).toBeNull();
}

describe("#183: dialogs are not forms", () => {
  it("Reminders: valid dialog, Save still submits the form, Escape still closes", async () => {
    const onClose = vi.fn();
    const onSaved = vi.fn();
    render(<I18nProvider><NotificationsDialog onClose={onClose} onSaved={onSaved} /></I18nProvider>);
    const dialog = await screen.findByRole("dialog", { name: "Reminders" });
    await waitFor(() => expect(dialog.getAttribute("aria-busy")).toBe("false"));
    expectValidDialog(dialog, "Reminders");
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(vi.mocked(fetch).mock.calls.some(([, init]) => (init as RequestInit | undefined)?.method === "PUT")).toBe(true);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  it("Monthly budget: valid dialog, Enter in the field submits, Escape cancels", async () => {
    const onSubmit = vi.fn(async () => {});
    const onCancel = vi.fn();
    render(<I18nProvider><BudgetDialog initial={null} defaultCurrency="TRY" onCancel={onCancel} onSubmit={onSubmit} /></I18nProvider>);
    const dialog = screen.getByRole("dialog", { name: "Monthly budget" });
    expectValidDialog(dialog, "Monthly budget");
    expect(document.activeElement).toBe(within(dialog).getByLabelText("Limit per month"));

    fireEvent.change(within(dialog).getByLabelText("Limit per month"), { target: { value: "1500" } });
    fireEvent.submit(within(dialog).getByLabelText("Limit per month").closest("form")!);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ amount: 1500, currency: "TRY" }));

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).toHaveBeenCalled();
  });

  it("Add subscription: valid dialog, and an empty Save shows the field errors as before", async () => {
    const onSubmit = vi.fn(async () => {});
    render(<I18nProvider><SubscriptionForm onCancel={() => {}} onSubmit={onSubmit} /></I18nProvider>);
    const dialog = screen.getByRole("dialog", { name: "Add subscription" });
    expectValidDialog(dialog, "Add subscription");

    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    // The form's own validation runs on submit: the empty name is marked invalid and nothing is sent.
    await waitFor(() => expect(within(dialog).getByLabelText("Service name").getAttribute("aria-invalid")).toBe("true"));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
