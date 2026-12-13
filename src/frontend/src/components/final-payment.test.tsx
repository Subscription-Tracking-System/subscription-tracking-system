// @vitest-environment jsdom
// Final payment of a cancelled subscription: stored dates only, no amounts computed.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Subscription } from "../api/types";
import { I18nProvider } from "../i18n";
import { finalPayment } from "../lib/finalPayment";
import { SubscriptionList } from "./SubscriptionList";

const TODAY = "2026-12-07";
const base: Subscription = { id: "1", name: "Netflix", price: 229.99, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-19T00:00:00Z", status: "CANCELLED", category: "VIDEO" };
const noop = () => {};

afterEach(() => { cleanup(); localStorage.clear(); });

describe("finalPayment()", () => {
  it("is only for cancelled subscriptions", () => {
    expect(finalPayment({ ...base, status: "ACTIVE" }, TODAY)).toBeNull();
    expect(finalPayment({ ...base, status: "PAUSED" }, TODAY)).toBeNull();
  });

  it("access ends on the stored renewal date; no payment after it", () => {
    expect(finalPayment(base, TODAY)).toEqual({ endsOn: "2026-12-19", daysLeft: 12, trial: false });
  });

  it("already ended when the renewal date is in the past", () => {
    expect(finalPayment({ ...base, renewalDate: "2026-11-30T00:00:00Z" }, TODAY)).toEqual({ endsOn: "2026-11-30", daysLeft: -7, trial: false });
  });

  it("a cancelled free trial ends with the trial, not at the renewal", () => {
    expect(finalPayment({ ...base, trialEndsAt: "2026-12-10T00:00:00Z" }, TODAY)).toEqual({ endsOn: "2026-12-10", daysLeft: 3, trial: true });
  });
});

describe("cancelled row", () => {
  it("labels the date as the end of access instead of a renewal; active rows still say Renews", () => {
    localStorage.setItem("sts.locale", "en-US");
    const subs: Subscription[] = [base, { ...base, id: "2", name: "Spotify", status: "ACTIVE", category: "MUSIC" }];
    render(<I18nProvider><SubscriptionList subs={subs} onAdd={noop} onEdit={noop} onStatus={noop} onDelete={noop} /></I18nProvider>);
    const rows = screen.getAllByRole("article");
    const cancelled = rows.find((r) => within(r).queryByText("Netflix"))!;
    const active = rows.find((r) => within(r).queryByText("Spotify"))!;
    expect(cancelled.querySelector(".sub-renew .lbl")!.textContent).toMatch(/Access ends|Ended/);
    expect(active.querySelector(".sub-renew .lbl")!.textContent).toBe("Renews");
  });
});
