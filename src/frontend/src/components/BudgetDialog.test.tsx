// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ApiProblem, NetworkError } from "../api/client";
import { I18nProvider } from "../i18n";
import { BudgetDialog } from "./BudgetDialog";

afterEach(cleanup);

it("FE-BUD-01 (US-11): saves a comma-decimal monthly budget in EUR", () => {
  // Arrange
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(
    <I18nProvider>
      <BudgetDialog initial={null} defaultCurrency="TRY" onCancel={vi.fn()} onSubmit={onSubmit} />
    </I18nProvider>,
  );
  const dialog = within(screen.getByRole("dialog", { name: "Monthly budget" }));

  // Act
  fireEvent.change(dialog.getByRole("textbox", { name: "Limit per month" }), {
    target: { value: "125,50" },
  });
  fireEvent.change(dialog.getByRole("combobox", { name: "Currency" }), {
    target: { value: "EUR" },
  });
  fireEvent.click(dialog.getByRole("button", { name: "Save" }));

  // Assert
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(onSubmit).toHaveBeenCalledWith({ amount: 125.5, currency: "EUR" });
});

function renderBudgetDialog(onSubmit = vi.fn().mockResolvedValue(undefined), onCancel = vi.fn()) {
  render(
    <I18nProvider>
      <BudgetDialog initial={null} defaultCurrency="TRY" onCancel={onCancel} onSubmit={onSubmit} />
    </I18nProvider>,
  );
  return screen.getByRole("dialog", { name: "Monthly budget" });
}

it.each(["abc", "-1"])("FE-BUD-02: rejects invalid amount %j and restores focus", (value) => {
  // Arrange
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const dialog = within(renderBudgetDialog(onSubmit));
  const amount = dialog.getByRole("textbox", { name: "Limit per month" });
  const save = dialog.getByRole("button", { name: "Save" });
  save.focus();

  // Act
  fireEvent.change(amount, { target: { value } });
  fireEvent.click(save);

  // Assert
  expect(dialog.getByRole("alert").textContent).toBe("Enter an amount greater than zero.");
  expect(onSubmit).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(amount);
});

it("FE-BUD-03: keeps the dialog open when pressed inside", () => {
  // Arrange
  const onCancel = vi.fn();
  const dialog = renderBudgetDialog(undefined, onCancel);

  // Act
  fireEvent.mouseDown(within(dialog).getByRole("heading", { name: "Monthly budget" }));

  // Assert
  expect(onCancel).not.toHaveBeenCalled();
  expect(screen.getByRole("dialog", { name: "Monthly budget" })).toBe(dialog);
});

it("FE-BUD-03: calls onCancel when the backdrop is pressed", () => {
  // Arrange
  const onCancel = vi.fn();
  const dialog = renderBudgetDialog(undefined, onCancel);
  const backdrop = dialog.parentElement!;

  // Act
  fireEvent.mouseDown(backdrop);

  // Assert
  expect(onCancel).toHaveBeenCalledTimes(1);
});

it.each([
  { source: "detail", detail: "The budget amount was rejected.", expected: "The budget amount was rejected." },
  { source: "title", detail: undefined, expected: "Bad Request" },
])("FE-BUD-04: shows API $source and re-enables Save", async ({ detail, expected }) => {
  // Arrange
  const onSubmit = vi.fn().mockRejectedValueOnce(new ApiProblem({
    type: "about:blank",
    title: "Bad Request",
    status: 400,
    code: "INVALID_INPUT",
    ...(detail === undefined ? {} : { detail }),
  }));
  const dialog = within(renderBudgetDialog(onSubmit));
  const amount = dialog.getByRole("textbox", { name: "Limit per month" });
  const save = dialog.getByRole<HTMLButtonElement>("button", { name: "Save" });

  // Act
  fireEvent.change(amount, { target: { value: "100" } });
  fireEvent.click(save);

  // Assert
  expect((await dialog.findByRole("alert")).textContent).toBe(expected);
  expect(save.disabled).toBe(false);
});

it("FE-BUD-05: lets the user retry saving after a network error", async () => {
  // Arrange
  const onSubmit = vi.fn().mockRejectedValueOnce(new NetworkError()).mockResolvedValueOnce(undefined);
  const dialog = within(renderBudgetDialog(onSubmit));
  const save = dialog.getByRole<HTMLButtonElement>("button", { name: "Save" });

  // Act
  fireEvent.change(dialog.getByRole("textbox", { name: "Limit per month" }), { target: { value: "100" } });
  fireEvent.click(save);

  // Assert
  expect((await dialog.findByRole("alert")).textContent).toBe("Could not reach the server. Check your connection and try again.");
  expect(save.disabled).toBe(false);
  expect(onSubmit).toHaveBeenCalledTimes(1);

  // Act and assert the retry
  fireEvent.click(save);
  expect(onSubmit).toHaveBeenCalledTimes(2);
  expect(onSubmit).toHaveBeenNthCalledWith(2, { amount: 100, currency: "TRY" });
});

it("FE-BUD-06: blocks resubmission and backdrop dismissal while saving", async () => {
  // Arrange
  let finishSave!: () => void;
  const pendingSave = new Promise<void>((resolve) => { finishSave = resolve; });
  const onSubmit = vi.fn().mockReturnValue(pendingSave);
  const onCancel = vi.fn();
  const form = renderBudgetDialog(onSubmit, onCancel);
  const dialog = within(form);
  const save = dialog.getByRole<HTMLButtonElement>("button", { name: "Save" });

  // Act
  fireEvent.change(dialog.getByRole("textbox", { name: "Limit per month" }), { target: { value: "100" } });
  fireEvent.click(save);

  // Assert the pending state before attempting another submission
  expect(save.disabled).toBe(true);
  expect(onSubmit).toHaveBeenCalledTimes(1);

  // Act
  fireEvent.click(save);
  fireEvent.submit(form);
  fireEvent.mouseDown(form.parentElement!);

  // Assert
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(onCancel).not.toHaveBeenCalled();
  expect(screen.getByRole("dialog", { name: "Monthly budget" })).toBe(form);
  finishSave();
  await pendingSave;
});
