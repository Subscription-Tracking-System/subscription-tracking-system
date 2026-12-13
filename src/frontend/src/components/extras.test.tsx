// @vitest-environment jsdom
// UI refresh extras: list search and sort (7), CSV export (8), loading skeleton (6), welcome tour (9).
// Item 5 (reduce transparency) is CSS only and is checked in the browser, not here.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import type { Subscription } from "../api/types";
import { I18nProvider } from "../i18n";
import { cell, separatorFor, subscriptionsCsv } from "../lib/csv";
import { signIn } from "../lib/session";
import { SubscriptionList } from "./SubscriptionList";
import { Tour, markTourPending, takeTourPending } from "./Tour";
import { readGlassChoice, resolveGlass } from "../lib/theme";

const SUBS: Subscription[] = [
  { id: "1", name: "Spotify", price: 59.99, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-08T00:00:00Z", status: "ACTIVE", category: "MUSIC" },
  { id: "2", name: "Adobe", price: 14.99, currency: "USD", billingCycle: "MONTHLY", renewalDate: "2026-12-20T00:00:00Z", status: "ACTIVE", category: "SOFTWARE" },
  { id: "3", name: "Netflix", price: 229.99, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-14T00:00:00Z", status: "PAUSED", category: "VIDEO", trialEndsAt: "2026-12-30T00:00:00Z" },
];

const names = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
const noop = () => {};
function renderList(onExported = noop) {
  render(<I18nProvider><SubscriptionList subs={SUBS} onAdd={noop} onEdit={noop} onStatus={noop} onDelete={noop} onExported={onExported} /></I18nProvider>);
}

beforeEach(() => { localStorage.clear(); localStorage.setItem("sts.locale", "en-US"); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("list search and sort (item 7)", () => {
  it("keeps the API order by default", () => {
    renderList();
    expect(names()).toEqual(["Spotify", "Adobe", "Netflix"]);
  });

  it("finds by name or category, ignoring case and accents, and says when nothing matches", () => {
    renderList();
    const box = screen.getByRole("searchbox", { name: "Search subscriptions" });
    fireEvent.change(box, { target: { value: "SPO" } });
    expect(names()).toEqual(["Spotify"]);
    fireEvent.change(box, { target: { value: "video" } });
    expect(names()).toEqual(["Netflix"]);
    fireEvent.change(box, { target: { value: "zzz" } });
    expect(screen.getByText('No subscription matches "zzz".')).toBeTruthy();
    expect(screen.getByRole("button", { name: "Download CSV" }).hasAttribute("disabled")).toBe(true);
  });

  it("sorts by name or by the next renewal; there is no price sort (no conversion in the UI)", () => {
    renderList();
    const sort = screen.getByRole("combobox", { name: "Sort" });
    expect(within(sort).getAllByRole("option").map((o) => o.getAttribute("value"))).toEqual(["added", "name", "renewal"]);
    fireEvent.change(sort, { target: { value: "name" } });
    expect(names()).toEqual(["Adobe", "Netflix", "Spotify"]);
    fireEvent.change(sort, { target: { value: "renewal" } });
    expect(names()).toEqual(["Spotify", "Netflix", "Adobe"]); // 8, 14, 20 December
    fireEvent.change(sort, { target: { value: "added" } });
    expect(names()).toEqual(["Spotify", "Adobe", "Netflix"]);
  });

  it("works together with the status filter", () => {
    renderList();
    fireEvent.click(screen.getByRole("button", { name: "Paused" }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "net" } });
    expect(names()).toEqual(["Netflix"]);
  });
});

describe("CSV export (item 8)", () => {
  const labels = { header: ["Name", "Category", "Price", "Currency", "Billing cycle", "Next renewal", "Status", "Trial ends"], category: (s: Subscription) => s.category, cycle: (s: Subscription) => s.billingCycle, status: (s: Subscription) => s.status };

  it("uses the locale's column and decimal separators and writes prices as the API gave them", () => {
    expect(separatorFor("tr-TR")).toBe(";");
    expect(separatorFor("en-US")).toBe(",");
    const en = subscriptionsCsv(SUBS, "en-US", labels).split("\r\n");
    expect(en[0]).toBe("﻿Name,Category,Price,Currency,Billing cycle,Next renewal,Status,Trial ends");
    expect(en[3]).toBe("Netflix,VIDEO,229.99,TRY,MONTHLY,2026-12-14,PAUSED,2026-12-30");
    const tr = subscriptionsCsv(SUBS, "tr-TR", labels).split("\r\n");
    expect(tr[1]).toBe("Spotify;MUSIC;59,99;TRY;MONTHLY;2026-12-08;ACTIVE;");
  });

  it("quotes separators and quotes, and blocks spreadsheet formulas in names", () => {
    expect(cell('A "B", C', ",")).toBe('"A ""B"", C"');
    expect(cell("=HYPERLINK(1)", ",")).toBe(`"'=HYPERLINK(1)"`);
    expect(cell("+90", ";")).toBe(`"'+90"`);
    expect(cell("Netflix", ",")).toBe("Netflix");
  });

  it("downloads the rows on screen and reports how many", () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      const created: Blob[] = [];
      const revokeObjectURL = vi.fn();
      vi.stubGlobal("URL", Object.assign(Object.create(URL), {
        createObjectURL: (blob: Blob) => { created.push(blob); return "blob:x"; },
        revokeObjectURL,
      }));
      const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(noop);
      const onExported = vi.fn();
      renderList(onExported);
      fireEvent.change(screen.getByRole("searchbox", { name: "Search subscriptions" }), { target: { value: "o" } });
      fireEvent.click(screen.getByRole("button", { name: "Download CSV" }));
      expect(click).toHaveBeenCalledOnce();
      expect(created).toHaveLength(1);
      expect(onExported).toHaveBeenCalledWith(3);
      vi.runOnlyPendingTimers();
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:x");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("loading skeleton (item 6)", () => {
  it("shows a decorative outline next to the Loading status until data arrives", async () => {
    vi.stubGlobal("fetch", () => new Promise(() => {}));
    signIn({ token: "t", email: "a@example.com" });
    render(<I18nProvider><App /></I18nProvider>);
    expect(screen.getByRole("status").getAttribute("aria-busy")).toBe("true");
    const sk = screen.getByTestId("skeleton");
    expect(sk.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("welcome tour (item 9)", () => {
  it("is pending only once after registration", () => {
    expect(takeTourPending()).toBe(false);
    markTourPending();
    expect(takeTourPending()).toBe(true);
    expect(takeTourPending()).toBe(false);
  });

  it("walks through four steps with Back, Next and Get started", () => {
    const onClose = vi.fn();
    render(<I18nProvider><Tour onClose={onClose} /></I18nProvider>);
    const dlg = screen.getByRole("dialog");
    expect(within(dlg).getByText("Step 1 of 4")).toBeTruthy();
    expect(within(dlg).queryByRole("button", { name: "Back" })).toBeNull();
    fireEvent.click(within(dlg).getByRole("button", { name: "Next" }));
    expect(screen.getByRole("dialog", { name: "Add your subscriptions" })).toBeTruthy();
    fireEvent.click(within(dlg).getByRole("button", { name: "Back" }));
    expect(screen.getByRole("dialog", { name: "Welcome! Four pages, one place" })).toBeTruthy();
    for (let i = 0; i < 3; i++) fireEvent.click(within(dlg).getByRole("button", { name: "Next" }));
    expect(within(dlg).getByText("Step 4 of 4")).toBeTruthy();
    fireEvent.click(within(dlg).getByRole("button", { name: "Get started" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("closes with Skip and with Escape", () => {
    const onClose = vi.fn();
    render(<I18nProvider><Tour onClose={onClose} /></I18nProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("glass effect setting (item 18)", () => {
  function renderWorkspace() {
    vi.stubGlobal("fetch", () => new Promise(() => {}));
    signIn({ token: "t", email: "a@example.com" });
    render(<I18nProvider><App /></I18nProvider>);
  }

  it("follows the system by default and can be switched off and on; the choice is kept", () => {
    renderWorkspace();
    expect(readGlassChoice()).toBe("auto");
    expect(document.documentElement.dataset.glass).toBe("glass");
    const btn = screen.getByRole("button", { name: "Glass effect" });
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(btn);
    expect(document.documentElement.dataset.glass).toBe("solid");
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    expect(localStorage.getItem("sts.glass")).toBe("solid");
    cleanup();
    renderWorkspace();
    expect(document.documentElement.dataset.glass).toBe("solid");
    fireEvent.click(screen.getByRole("button", { name: "Glass effect" }));
    expect(localStorage.getItem("sts.glass")).toBe("glass");
  });

  it("auto becomes solid when the system asks for less transparency or more contrast", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduced-transparency"), media: q, addEventListener: () => {}, removeEventListener: () => {} }));
    expect(resolveGlass("auto")).toBe("solid");
    expect(resolveGlass("glass")).toBe("glass");
    expect(resolveGlass("solid")).toBe("solid");
  });

  it("is also in the command palette", () => {
    renderWorkspace();
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    const opt = screen.getByRole("option", { name: /Turn off the glass effect/ });
    fireEvent.click(opt);
    expect(document.documentElement.dataset.glass).toBe("solid");
  });
});

describe("count-up (item 20)", () => {
  it("animates on mount and on a trigger change, not on a data change, and ends on the real value", async () => {
    const { useCountUp } = await import("../lib/motion");
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: false, media: q, addEventListener: noop, removeEventListener: noop }));
    let now = 0; const frames: FrameRequestCallback[] = [];
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => { frames.push(f); return frames.length; });
    vi.stubGlobal("cancelAnimationFrame", noop);
    const seen: (number | null)[] = [];
    function Probe({ v, k }: { v: number; k: string }) { const c = useCountUp(v, k, 100); seen.push(c); return <span data-testid="p">{c ?? v}</span>; }
    const { rerender } = render(<Probe v={200} k="a" />);
    const flush = (t: number) => { now = t; const f = frames.splice(0); f.forEach((cb) => act(() => cb(t))); };
    const { act } = await import("@testing-library/react");
    flush(50);
    const mid = Number(screen.getByTestId("p").textContent);
    expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(200);
    flush(200);
    expect(screen.getByTestId("p").textContent).toBe("200");
    rerender(<Probe v={300} k="a" />); // data change: no animation
    expect(frames).toHaveLength(0);
    expect(screen.getByTestId("p").textContent).toBe("300");
    rerender(<Probe v={3600} k="b" />); // trigger change: animates from 300
    expect(frames.length).toBeGreaterThan(0);
    flush(1000); flush(1100);
    expect(screen.getByTestId("p").textContent).toBe("3600");
  });

  it("is off when the user asks for less motion", async () => {
    const { canAnimate } = await import("../lib/motion");
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduced-motion"), media: q, addEventListener: noop, removeEventListener: noop }));
    expect(canAnimate()).toBe(false);
  });
});

describe("Excel export: readable whatever the language of the app or of Excel", () => {
  const labels = { header: ["Name", "Category", "Price", "Currency", "Billing cycle", "Next renewal", "Status", "Trial ends"], category: (s: Subscription) => s.category, cycle: (s: Subscription) => s.billingCycle, status: (s: Subscription) => s.status };
  const text = (u: Uint8Array) => new TextDecoder().decode(u);

  it("writes a ZIP package with the workbook parts, real numbers and dates, and text that is never a formula", async () => {
    const { crc32, colName, dateSerial } = await import("../lib/xlsx");
    const { subscriptionsXlsx } = await import("../lib/csv");
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
    expect([colName(0), colName(7), colName(26)]).toEqual(["A", "H", "AA"]);
    expect(dateSerial("2026-12-14")).toBe(46370);
    const evil = { ...SUBS[0]!, name: '=HYPERLINK("http://x") & <b>' };
    const file = subscriptionsXlsx([evil, ...SUBS.slice(1)], labels, "Subscriptions");
    expect([...file.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04]);
    const all = text(file);
    for (const part of ["[Content_Types].xml", "xl/workbook.xml", "xl/styles.xml", "xl/worksheets/sheet1.xml", "_rels/.rels", "xl/_rels/workbook.xml.rels"]) expect(all).toContain(part);
    expect(all).toContain('<c r="C2" s="3"><v>59.99</v></c>');
    expect(all).toContain('<c r="F4" s="2"><v>46370</v></c>');
    expect(all).toContain("=HYPERLINK(&quot;http://x&quot;) &amp; &lt;b&gt;");
    expect(all).not.toMatch(/<f>/);
    expect(all).toContain('<sheet name="Subscriptions"');
  });

  it("the Excel button sits before the CSV one, downloads an .xlsx of the rows on screen and reports it", () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      const created: Blob[] = [];
      vi.stubGlobal("URL", Object.assign(Object.create(URL), { createObjectURL: (b: Blob) => { created.push(b); return "blob:x"; }, revokeObjectURL: vi.fn() }));
      let filename = "";
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) { filename = this.download; });
      const onExported = vi.fn();
      renderList(onExported);
      const buttons = [...document.querySelectorAll(".list-tools button")].map((b) => b.textContent);
      expect(buttons.indexOf("Download Excel")).toBe(buttons.indexOf("Download CSV") - 1);
      fireEvent.change(screen.getByRole("searchbox", { name: "Search subscriptions" }), { target: { value: "o" } });
      fireEvent.click(screen.getByRole("button", { name: "Download Excel" }));
      expect(created[0]!.type).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      expect(filename).toMatch(/^subscriptions-\d{4}-\d{2}-\d{2}\.xlsx$/);
      expect(onExported).toHaveBeenCalledWith(3, "xlsx");
      vi.runOnlyPendingTimers();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("CSV separators follow the computer that opens the file, not the app language", () => {
  it("separatorFor covers decimal-comma locales; readerLocale uses browser languages and the Istanbul clock", async () => {
    const { readerLocale } = await import("../lib/csv");
    expect([separatorFor("de-DE"), separatorFor("fr-FR"), separatorFor("en-GB")]).toEqual([";", ";", ","]);
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US", "tr"]);
    expect(readerLocale()).toBe("tr-TR");
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-GB"]);
    vi.spyOn(navigator, "language", "get").mockReturnValue("en-GB");
    const tz = vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions");
    tz.mockReturnValue({ ...new Intl.DateTimeFormat().resolvedOptions(), timeZone: "Europe/London" });
    expect(readerLocale()).toBe("en-GB");
    tz.mockReturnValue({ ...new Intl.DateTimeFormat("en-GB", { timeZone: "UTC" }).resolvedOptions(), timeZone: "Europe/Istanbul" });
    expect(readerLocale()).toBe("tr-TR");
  });

  it("an English app on a Turkish computer writes ';' and decimal commas, with English headers", async () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["tr-TR"]);
    const created: Blob[] = [];
    vi.stubGlobal("URL", Object.assign(Object.create(URL), { createObjectURL: (b: Blob) => { created.push(b); return "blob:x"; }, revokeObjectURL: vi.fn() }));
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(noop);
    renderList();
    fireEvent.click(screen.getByRole("button", { name: "Download CSV" }));
    const text = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsText(created[0]!); });
    const lines = text.split("\r\n");
    expect(lines[0]!.replace(/^\uFEFF/, "")).toBe("Name;Category;Price;Currency;Billing cycle;Next renewal;Status;Trial ends"); // FileReader drops the BOM
    expect(lines[1]).toBe("Spotify;Music;59,99;TRY;Monthly;2026-12-08;Active;");
  });
});
