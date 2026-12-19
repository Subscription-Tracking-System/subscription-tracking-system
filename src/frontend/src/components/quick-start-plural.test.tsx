// @vitest-environment jsdom
// #187 (Pelin, P3): with one row left, the Quick Start button read "Save 1 subscriptions". English needs the
// singular for exactly one row, also after a partial save; Turkish keeps "{n} aboneliği kaydet" for any number.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n";
import en from "../i18n/en.json";
import tr from "../i18n/tr.json";
import { QuickStart, doneMessage, saveLabel } from "./QuickStart";

const fill = (n: number) => (key: string, vars?: Record<string, string | number>) =>
  (key in en ? (en as Record<string, string>)[key]! : key).replace("{n}", String(vars?.n ?? n));
const fillTr = (key: string, vars?: Record<string, string | number>) => (tr as Record<string, string>)[key]!.replace("{n}", String(vars?.n ?? ""));

beforeEach(() => { localStorage.clear(); });
afterEach(() => { cleanup(); });

describe("#187: Quick Start singular and plural", () => {
  it("English: 'Save 1 subscription', 'Save 2 subscriptions', '1 subscription added.', '3 subscriptions added.'", () => {
    expect(saveLabel(fill(1), 1)).toBe("Save 1 subscription");
    expect(saveLabel(fill(2), 2)).toBe("Save 2 subscriptions");
    expect(saveLabel(fill(5), 5)).toBe("Save 5 subscriptions");
    expect(doneMessage(fill(1), 1)).toBe("1 subscription added.");
    expect(doneMessage(fill(3), 3)).toBe("3 subscriptions added.");
  });

  it("Turkish keeps the same form for any number", () => {
    expect(saveLabel(fillTr, 1)).toBe("1 aboneliği kaydet");
    expect(saveLabel(fillTr, 2)).toBe("2 aboneliği kaydet");
    expect(doneMessage(fillTr, 1)).toBe("1 abonelik eklendi.");
    expect(doneMessage(fillTr, 4)).toBe("4 abonelik eklendi.");
  });

  it("after a partial save the retry button reads 'Save 1 subscription' and retries only the pending row", async () => {
    const onCreate = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("aborted")).mockResolvedValueOnce(undefined);
    const onDone = vi.fn();
    render(<I18nProvider><QuickStart onClose={vi.fn()} onCreate={onCreate} onDone={onDone} /></I18nProvider>);
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: "Netflix" }));
    fireEvent.click(dialog.getByRole("button", { name: "Spotify" }));
    fireEvent.click(dialog.getByRole("button", { name: "Continue (2 selected)" }));
    for (const price of dialog.getAllByLabelText("Price")) fireEvent.change(price, { target: { value: "25" } });
    for (const date of dialog.getAllByLabelText("Next renewal date")) fireEvent.change(date, { target: { value: "2026-12-30" } });

    fireEvent.click(dialog.getByRole("button", { name: "Save 2 subscriptions" }));
    const retry = await dialog.findByRole("button", { name: "Save 1 subscription" });
    expect(dialog.queryByRole("button", { name: "Save 1 subscriptions" })).toBeNull();

    fireEvent.click(retry);
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(1)); // the retry saved one row, so the toast reads "1 subscription added."
    expect(onCreate.mock.calls.map(([row]) => row.name)).toEqual(["Netflix", "Spotify", "Spotify"]);
  });
});
