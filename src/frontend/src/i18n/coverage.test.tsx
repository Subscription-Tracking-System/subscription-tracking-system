// @vitest-environment jsdom
// TR/EN must cover the whole app (US-01, NFR-USA-01): after switching to Turkish no English UI text
// may remain on any screen or dialog, and vice versa.
import { signIn } from "../lib/session";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { v05Route } from "../test/fakeApi";
import { App } from "../App";
import type { Subscription } from "../api/types";
import en from "./en.json";
import tr from "./tr.json";
import { CATALOG } from "../lib/catalog";
import { I18nProvider } from "./index";

const subs: Subscription[] = [
  { id: "SUB-1", name: "Netflix", price: 15.99, currency: "USD", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z", status: "ACTIVE", category: "VIDEO" },
  { id: "SUB-2", name: "Gym", price: 600, currency: "TRY", billingCycle: "YEARLY", renewalDate: "2027-01-15T00:00:00Z", status: "PAUSED", category: "VIDEO" },
];
let failList = false;

beforeEach(() => {
  failList = false;
  localStorage.clear();
  signIn({ token: "test-token-user-1", email: null });
  vi.stubGlobal("fetch", vi.fn((url: string, init: RequestInit = {}) => {
    const lang = (init.headers as Record<string, string>)["Accept-Language"];
    const json = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }));
    const extra = v05Route(url, init);
    if (extra) return extra;
    if (url.startsWith("/dashboard/summary")) return json(200, { totalMonthlyExpense: 849.5, baseCurrency: "TRY", activeSubscriptionsCount: 1 });
    if (failList) return json(401, { type: "about:blank", title: lang === "tr-TR" ? "Yetkisiz" : "Unauthorized", status: 401, code: "UNAUTHORIZED", detail: "x" });
    return json(200, subs);
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

/** Words of the other language that must not be visible. Short or shared strings are skipped. */
function leftovers(other: Record<string, string>, own: Record<string, string>) {
  // Brand names of popular services (e.g. "Apple Music") are not UI text.
  let text = document.body.textContent ?? "";
  for (const s of CATALOG) text = text.replaceAll(s.name, "");
  const ownValues = new Set(Object.values(own));
  return Object.entries(other)
    .filter(([k, v]) => !k.startsWith("proto.") && v.length > 3 && !ownValues.has(v) && !v.includes("{"))
    .filter(([, v]) => text.includes(v))
    .map(([k]) => k);
}

async function visitEverything(langButton: "TR" | "EN") {
  render(<I18nProvider><App /></I18nProvider>);
  await screen.findByTestId("total");
  fireEvent.click(within(screen.getByRole("banner")).getByText(langButton));
  const seen: string[][] = [];
  const check = () => seen.push(langButton === "TR" ? leftovers(en, tr) : leftovers(tr, en));

  check(); // dashboard
  const nav = within(screen.getByRole("navigation"));
  fireEvent.click(nav.getAllByRole("button")[1]!); // subscriptions list
  check();
  fireEvent.click(within(screen.getByTestId("sub-SUB-1")).getAllByRole("button")[0]!); // edit form
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: langButton === "TR" ? "Kaydet" : "Save" }));
  check(); // with the "nothing changed" message
  fireEvent.keyDown(document, { key: "Escape" });
  fireEvent.click(within(screen.getByTestId("sub-SUB-1")).getAllByRole("button").at(-1)!); // delete dialog
  check();
  fireEvent.keyDown(document, { key: "Escape" });

  // add form with popular services and the free-trial fields, after a failed save
  fireEvent.click(screen.getAllByRole("button", { name: new RegExp(langButton === "TR" ? "Abonelik ekle" : "Add subscription") })[0]!);
  const form = within(screen.getByRole("dialog"));
  fireEvent.click(form.getByRole("checkbox"));
  fireEvent.click(form.getByRole("button", { name: langButton === "TR" ? "Kaydet" : "Save" }));
  check();
  fireEvent.keyDown(document, { key: "Escape" });

  fireEvent.click(nav.getAllByRole("button")[0]!); // dashboard -> budget dialog
  fireEvent.click(screen.getByRole("button", { name: langButton === "TR" ? "Bütçe belirle" : "Set budget" }));
  check();
  fireEvent.keyDown(document, { key: "Escape" });

  fireEvent.click(nav.getAllByRole("button")[2]!); // calendar
  check();
  fireEvent.click(nav.getAllByRole("button")[3]!); // simulator
  await screen.findByRole("table");
  check();

  fireEvent.click(screen.getByRole("button", { name: langButton === "TR" ? tr["notify.open"] : en["notify.open"] })); // reminders dialog
  await screen.findByRole("dialog");
  check();
  fireEvent.keyDown(document, { key: "Escape" });

  fireEvent.click(screen.getByRole("button", { name: langButton === "TR" ? tr["auth.logout"] : en["auth.logout"] })); // sign-in screen
  await screen.findByRole("heading", { level: 1 });
  check();
  fireEvent.click(screen.getByRole("button", { name: langButton === "TR" ? tr["auth.toRegister"] : en["auth.toRegister"] }));
  check();
  return seen.flat();
}

describe("the whole UI follows the selected language", () => {
  it("shows no English text after switching to TR", async () => {
    expect(await visitEverything("TR")).toEqual([]);
    expect(document.title).toBe(`${tr["auth.register"]} · ${tr["app.name"]}`);
  });

  it("shows no Turkish text after switching back to EN", async () => {
    localStorage.setItem("sts.lang", "tr-TR");
    expect(await visitEverything("EN")).toEqual([]);
    expect(document.title).toBe(`${en["auth.register"]} · ${en["app.name"]}`);
  });

  it("an expired session leads to the sign-in screen, which follows the language", async () => {
    failList = true;
    render(<I18nProvider><App /></I18nProvider>);
    expect((await screen.findByText(en["auth.expired"])).getAttribute("role")).toBe("status");
    expect(leftovers(tr, en)).toEqual([]);
    fireEvent.click(screen.getByText("TR"));
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe(tr["auth.expired"]));
    expect(leftovers(en, tr)).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: tr["auth.toRegister"] }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(tr["auth.register"]);
    expect(leftovers(en, tr)).toEqual([]);
  });
});
