// @vitest-environment jsdom
// MVP validation (13 Dec 2026): a YouTube Premium trial showed "Renews 25 Dec" on the card while the trial
// ended on 31 Dec. Payments inside a trial are free (the forecast skips them), so during a trial the row
// shows the first paid payment from GET /dashboard/forecast as "First charge".
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Subscription } from "../api/types";
import { I18nProvider } from "../i18n";
import { SubscriptionList, firstPaidDates, inTrial } from "./SubscriptionList";

const noop = () => {};
const yt: Subscription = {
  id: "YT", name: "YouTube Premium", price: 30, currency: "TRY", billingCycle: "MONTHLY", status: "ACTIVE",
  category: "VIDEO", renewalDate: "2026-12-25T00:00:00.000Z", trialEndsAt: "2026-12-31T00:00:00.000Z",
};
const netflix: Subscription = { ...yt, id: "NF", name: "Netflix", price: 500, renewalDate: "2026-12-20T00:00:00.000Z", trialEndsAt: undefined };
// The forecast has no YouTube payment on 25 Dec (inside the trial); the first one is 25 Jan.
const payments = [
  { subscriptionId: "NF", date: "2026-12-20" }, { subscriptionId: "YT", date: "2027-01-25" },
  { subscriptionId: "NF", date: "2027-01-20" }, { subscriptionId: "YT", date: "2027-02-25" },
];

beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["Date"] }); vi.setSystemTime(new Date(2026, 11, 13, 12)); localStorage.setItem("sts.locale", "en-US"); });
afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers(); });

const label = (name: string) => {
  const row = screen.getAllByRole("article").find((r) => within(r).queryByText(name))!;
  return [row.querySelector(".sub-renew .lbl")!.textContent, row.querySelector(".sub-renew")!.textContent];
};

describe("free trial: first charge instead of a renewal inside the trial", () => {
  it("picks each subscription's first upcoming forecast payment", () => {
    expect(firstPaidDates(payments, "2026-12-13")).toEqual({ NF: "2026-12-20", YT: "2027-01-25" });
    expect(firstPaidDates(payments, "2026-12-21")).toEqual({ NF: "2027-01-20", YT: "2027-01-25" });
  });

  it("knows when a trial is running", () => {
    expect(inTrial(yt, "2026-12-13")).toBe(true);
    expect(inTrial(yt, "2026-12-31")).toBe(true);
    expect(inTrial(yt, "2027-01-01")).toBe(false);
    expect(inTrial({ ...yt, status: "CANCELLED" }, "2026-12-13")).toBe(false);
    expect(inTrial(netflix, "2026-12-13")).toBe(false);
  });

  it("shows 'First charge 25 Jan' for the trial and keeps 'Renews' for the others", () => {
    render(<I18nProvider><SubscriptionList subs={[netflix, yt]} firstPaid={firstPaidDates(payments, "2026-12-13")} onAdd={noop} onEdit={noop} onStatus={noop} onDelete={noop} /></I18nProvider>);
    const [ytLabel, ytText] = label("YouTube Premium");
    expect(ytLabel).toBe("First charge");
    expect(ytText).toContain("Jan 25, 2027");
    expect(ytText).not.toContain("Dec 25");
    expect(label("Netflix")).toEqual(["Renews", expect.stringContaining("Dec 20, 2026")]);
  });

  it("falls back to the stored renewal date when the forecast has no payment (or after the trial)", () => {
    render(<I18nProvider><SubscriptionList subs={[yt]} firstPaid={{}} onAdd={noop} onEdit={noop} onStatus={noop} onDelete={noop} /></I18nProvider>);
    expect(label("YouTube Premium")).toEqual(["Renews", expect.stringContaining("Dec 25, 2026")]);
    cleanup();
    vi.setSystemTime(new Date(2027, 0, 2, 12));
    render(<I18nProvider><SubscriptionList subs={[yt]} firstPaid={{ YT: "2027-01-25" }} onAdd={noop} onEdit={noop} onStatus={noop} onDelete={noop} /></I18nProvider>);
    expect(label("YouTube Premium")[0]).toBe("Renews");
  });

  it("is in Turkish too", () => {
    localStorage.setItem("sts.lang", "tr-TR");
    render(<I18nProvider><SubscriptionList subs={[yt]} firstPaid={{ YT: "2027-01-25" }} onAdd={noop} onEdit={noop} onStatus={noop} onDelete={noop} /></I18nProvider>);
    expect(label("YouTube Premium")[0]).toBe("İlk ücretli ödeme");
  });
});
