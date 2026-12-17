// @vitest-environment jsdom
// #156 (Pelin, P3): closing the browser's permission prompt leaves the permission at "default".
// That is not a block: the dialog must say permission was not given yet and let the user try again.
// Only a "denied" permission sends the user to the site settings.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n";
import { signIn } from "../lib/session";
import { NotificationsDialog } from "./NotificationsDialog";

const NOT_YET = "Notifications were not allowed yet. Try again and choose Allow when the browser asks.";
const BLOCKED = "Notifications are blocked in this browser. Allow them in the site settings.";

const shown: string[] = [];
let permission: NotificationPermission = "default";
class FakeNotification {
  static get permission() { return permission; }
  static readonly requestPermission = vi.fn<() => Promise<NotificationPermission>>();
  constructor(title: string) { shown.push(title); }
}

beforeEach(() => {
  shown.length = 0;
  permission = "default";
  FakeNotification.requestPermission.mockReset();
  localStorage.clear();
  signIn({ token: "test-token-user-1", email: null });
  vi.stubGlobal("Notification", FakeNotification);
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ email: null, emailEnabled: false, daysBefore: [1, 3, 7], locale: "en-US" }), { status: 200 })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const openDialog = async (lang?: "tr") => {
  if (lang) localStorage.setItem("sts.lang", "tr-TR");
  render(<I18nProvider><NotificationsDialog onClose={() => {}} onSaved={() => {}} /></I18nProvider>);
  const dialog = await screen.findByRole("dialog");
  await waitFor(() => expect(dialog.getAttribute("aria-busy")).toBe("false"));
  return dialog;
};
const testButton = (dialog: HTMLElement, name = "Send a test notification") => within(dialog).getByRole("button", { name });

describe("#156: closed permission prompt", () => {
  it("is not reported as blocked; the button stays and a second try can succeed", async () => {
    FakeNotification.requestPermission.mockResolvedValueOnce("default"); // prompt closed, nothing stored
    const dialog = await openDialog();
    fireEvent.click(testButton(dialog));

    const alert = await within(dialog).findByRole("alert");
    expect(alert.textContent).toBe(NOT_YET);
    expect(dialog.textContent).not.toContain(BLOCKED);
    expect(shown).toEqual([]);

    // The user tries again and allows it this time.
    FakeNotification.requestPermission.mockImplementationOnce(async () => { permission = "granted"; return "granted"; });
    fireEvent.click(testButton(dialog));
    expect((await within(dialog).findByRole("status")).textContent).toContain("A test notification was sent to this device.");
    expect(shown).toHaveLength(1);
  });

  it("a denied permission is still reported as blocked", async () => {
    FakeNotification.requestPermission.mockImplementationOnce(async () => { permission = "denied"; return "denied"; });
    const dialog = await openDialog();
    fireEvent.click(testButton(dialog));
    expect((await within(dialog).findByRole("alert")).textContent).toBe(BLOCKED);
    expect(shown).toEqual([]);
  });

  it("is explained in Turkish too", async () => {
    FakeNotification.requestPermission.mockResolvedValueOnce("default");
    const dialog = await openDialog("tr");
    fireEvent.click(testButton(dialog, "Deneme bildirimi gönder"));
    expect((await within(dialog).findByRole("alert")).textContent).toBe("Bildirimlere henüz izin verilmedi. Tekrar deneyin ve tarayıcı sorduğunda İzin ver'i seçin.");
  });
});
