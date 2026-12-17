// @vitest-environment jsdom
// #155 (Pelin, P2): the browser can create the test notification and report an `error` event afterwards.
// The dialog must then show the failure message instead of keeping "A test notification was sent".
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n";
import { signIn } from "../lib/session";
import { NotificationsDialog } from "./NotificationsDialog";

const SENT = "A test notification was sent to this device.";
const FAILED = "This browser did not show the notification.";

/** A page notification that is created normally; the test fires its `error` event later. */
const created: EventTarget[] = [];
class LateErrorNotification extends EventTarget {
  static readonly permission: NotificationPermission = "granted";
  static readonly requestPermission = vi.fn(async () => "granted" as NotificationPermission);
  constructor() { super(); created.push(this); }
}

beforeEach(() => {
  created.length = 0;
  localStorage.clear();
  signIn({ token: "test-token-user-1", email: null });
  vi.stubGlobal("Notification", LateErrorNotification);
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ email: null, emailEnabled: false, daysBefore: [1, 3, 7], locale: "en-US" }), { status: 200 })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const openDialog = async () => {
  render(<I18nProvider><NotificationsDialog onClose={() => {}} onSaved={() => {}} /></I18nProvider>);
  const dialog = await screen.findByRole("dialog", { name: "Reminders" });
  await waitFor(() => expect(dialog.getAttribute("aria-busy")).toBe("false"));
  return dialog;
};
const sendTest = (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole("button", { name: "Send a test notification" }));

describe("#155: a late error after the test notification", () => {
  it("replaces the success message with the failure message", async () => {
    const dialog = await openDialog();
    sendTest(dialog);
    expect((await within(dialog).findByRole("status")).textContent).toContain(SENT);

    created[0]!.dispatchEvent(new Event("error"));

    expect((await within(dialog).findByRole("alert")).textContent).toContain(FAILED);
    expect(dialog.textContent).not.toContain(SENT);
  });

  it("keeps the success message when no error follows", async () => {
    const dialog = await openDialog();
    sendTest(dialog);
    expect((await within(dialog).findByRole("status")).textContent).toContain(SENT);
    await new Promise((r) => setTimeout(r, 50));
    expect(within(dialog).queryByRole("alert")).toBeNull();
  });

  it("ignores a late error from an older attempt", async () => {
    const dialog = await openDialog();
    sendTest(dialog);
    await within(dialog).findByRole("status");
    sendTest(dialog);
    await waitFor(() => expect(created).toHaveLength(2));
    await within(dialog).findByRole("status");

    created[0]!.dispatchEvent(new Event("error")); // the first notification fails after the second was sent

    await new Promise((r) => setTimeout(r, 50));
    expect(within(dialog).getByRole("status").textContent).toContain(SENT);
    expect(within(dialog).queryByRole("alert")).toBeNull();
  });

  it("reports the error from the latest attempt", async () => {
    const dialog = await openDialog();
    sendTest(dialog);
    await within(dialog).findByRole("status");
    sendTest(dialog);
    await waitFor(() => expect(created).toHaveLength(2));

    created[1]!.dispatchEvent(new Event("error"));

    expect((await within(dialog).findByRole("alert")).textContent).toContain(FAILED);
  });
});
