// @vitest-environment jsdom
// #182 (Pelin, P2): after a partial Quick Start save, the saved row was faded with `.qs-row.done { opacity: .7 }`.
// The opacity also faded its "✓ Saved" text: axe measured 3.09:1 on develop, below WCAG 2.2 AA (4.5:1).
// The saved row must stay distinguishable without lowering the text contrast, and the failed row must stay retryable.
import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n";
import { QuickStart } from "./QuickStart";

afterEach(() => { cleanup(); });

// Tests run from src/frontend (as in CI and `npm test`).
const css = readFileSync("src/styles.css", "utf8");
const rules = (selector: RegExp) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => selector.test(m[1]!)).map((m) => m[2]!);

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};
/** A token's value in the light (:root) or dark (:root[data-theme="dark"]) block. */
const token = (name: string, theme: "light" | "dark") => {
  const block = theme === "light" ? /:root\{([^}]*)\}/.exec(css)![1]! : /:root\[data-theme="dark"\]\{([^}]*)\}/.exec(css)![1]!;
  return new RegExp(`--${name}:(#[0-9A-Fa-f]{6})`).exec(block)![1]!;
};
/** The colour of `.ok-text` in a theme: a hex value or a var(--token), whichever styles.css uses. */
const okText = (theme: "light" | "dark") => {
  const darkRule = /:root\[data-theme="dark"\] \.ok-text\{color:([^;}]+)/.exec(css)?.[1];
  const value = (theme === "dark" && darkRule) || /\n\.ok-text\{color:([^;}]+)/.exec(css)![1]!;
  const v = /var\(--([a-z0-9-]+)\)/.exec(value);
  return v ? token(v[1]!, theme) : value.trim();
};

describe("#182: Quick Start saved row", () => {
  it("is not faded with opacity, so its text keeps full contrast", () => {
    for (const body of rules(/\.qs-row/)) expect(body).not.toMatch(/opacity/);
    for (const body of rules(/\.qs-name|\.ok-text/)) expect(body).not.toMatch(/opacity/);
  });

  it("stays distinguishable: a saved row has its own edge", () => {
    const done = rules(/\.qs-row\.done/).join(";");
    expect(done).toMatch(/border-color:var\(--green-700\)/);
    expect(done).toMatch(/box-shadow:inset/);
  });

  it.each(["light", "dark"] as const)("'✓ Saved' reaches 4.5:1 on the row surface (%s theme)", (theme) => {
    expect(contrast(okText(theme), token("control", theme))).toBeGreaterThanOrEqual(4.5);
  });

  it("after a partial save: the saved row is marked and locked, the failed one keeps its error and is retried alone", async () => {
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

    const retry = await dialog.findByRole("button", { name: /^Save 1 subscriptions?$/ }); // either wording (#187 makes it singular)
    const [saved, failed] = screen.getAllByRole("listitem");
    expect(saved!.className).toBe("qs-row done");
    expect(within(saved!).getByText(/Saved/).className).toBe("ok-text");
    expect(within(saved!).getByLabelText("Price")).toHaveProperty("disabled", true);
    expect(failed!.className).toBe("qs-row");
    expect(within(failed!).getByRole("alert")).toBeTruthy();

    fireEvent.click(retry);
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce());
    expect(onCreate.mock.calls.map(([row]) => row.name)).toEqual(["Netflix", "Spotify", "Spotify"]);
  });
});
