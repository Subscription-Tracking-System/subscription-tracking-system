// @vitest-environment jsdom
// Local accounts (contract v0.6.0): sign-in / sign-up screen, session, sign-out.
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import type { Subscription } from "../api/types";
import { I18nProvider } from "../i18n";
import { getSession, signIn } from "../lib/session";
import { v05Route } from "../test/fakeApi";

type Reply = { status: number; body?: unknown } | "network";
let authReply: Reply;
let calls: { url: string; method: string; auth?: string; body?: unknown }[];
const subsByToken: Record<string, Subscription[]> = {
  "tok-a": [{ id: "SUB-1", name: "Spotify", price: 60, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z", status: "ACTIVE", category: "MUSIC" }],
  "tok-b": [{ id: "SUB-2", name: "QA Cloud B", price: 90, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-03T00:00:00Z", status: "ACTIVE", category: "CLOUD" }],
};

function fakeFetch(url: string, init: RequestInit = {}) {
  const method = init.method ?? "GET";
  const auth = (init.headers as Record<string, string>).Authorization;
  calls.push({ url, method, auth, body: init.body ? JSON.parse(init.body as string) : undefined });
  const json = (status: number, b?: unknown) => Promise.resolve(new Response(b === undefined ? null : JSON.stringify(b), { status }));
  if (url.startsWith("/auth/")) {
    if (authReply === "network") return Promise.reject(new TypeError("offline"));
    return json(authReply.status, authReply.body);
  }
  const token = auth?.replace("Bearer ", "") ?? "";
  if (!(token in subsByToken)) return json(401, { type: "about:blank", title: "Unauthorized", status: 401, code: "UNAUTHORIZED" });
  const extra = v05Route(url, init);
  if (extra) return extra;
  if (url.startsWith("/dashboard/summary")) return json(200, { totalMonthlyExpense: 60, baseCurrency: "TRY", activeSubscriptionsCount: subsByToken[token]!.length });
  return json(200, subsByToken[token]);
}

const ok = (token: string, email: string): Reply => ({ status: 200, body: { token, expiresAt: "2026-12-07T12:00:00Z", user: { id: "usr_1", email } } });
const problem = (status: number, code: string): Reply => ({ status, body: { type: "about:blank", title: "x", status, code, detail: "server text" } });

beforeEach(() => {
  localStorage.clear();
  calls = [];
  authReply = ok("tok-a", "furkan@example.com");
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const renderApp = () => render(<I18nProvider><App /></I18nProvider>);
const fill = (email: string, password: string) => {
  fireEvent.change(screen.getByLabelText("E-mail address"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
};

describe("sign-in screen", () => {
  it("is shown without a session and signs in to the user's own data", async () => {
    renderApp();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Sign in");
    expect(document.title).toBe("Sign in · Subscription Tracking System");
    fill(" Furkan@Example.com ", "correct horse 1");
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await screen.findByTestId("total");
    expect(calls[0]).toMatchObject({ url: "/auth/login", method: "POST", auth: undefined, body: { email: "Furkan@Example.com", password: "correct horse 1" } });
    expect(calls.filter((c) => !c.url.startsWith("/auth/")).every((c) => c.auth === "Bearer tok-a")).toBe(true);
    expect(getSession()).toEqual({ token: "tok-a", email: "furkan@example.com" });
    expect(screen.getByRole("button", { name: "Sign out" }).getAttribute("title")).toBe("Signed in as furkan@example.com · Sign out");
  });

  it("creates an account", async () => {
    authReply = { status: 201, body: (ok("tok-b", "new@example.com") as { body: unknown }).body };
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Create one" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Create account");
    expect(screen.getByLabelText("Password").getAttribute("autocomplete")).toBe("new-password");
    fill("new@example.com", "12345678");
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    await screen.findByRole("button", { name: "Sign out" });
    // UI refresh item 9: a new account gets a card that offers the welcome tour; nothing opens by itself.
    const offer = screen.getByRole("region", { name: "New here?" });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(within(offer).getByRole("button", { name: "Start the tour" }));
    expect(screen.getByRole("dialog", { name: "Welcome! Four pages, one place" })).toBeTruthy();
    expect(localStorage.getItem("sts.tour")).toBe("done");
    expect(calls[0]!.url).toBe("/auth/register");
    expect(getSession()?.email).toBe("new@example.com");
  });

  it.each([
    {
      locale: "en-US", open: "Create one", title: "Create account",
      emailLabel: "E-mail address", passwordLabel: "Password",
      message: "An account with this e-mail address already exists. Sign in instead.",
    },
    {
      locale: "tr-TR", open: "Hesap oluşturun", title: "Hesap oluştur",
      emailLabel: "E-posta adresi", passwordLabel: "Şifre",
      message: "Bu e-posta adresiyle bir hesap zaten var. Giriş yapmayı deneyin.",
    },
  ])("FE-AUTH-03: rejects duplicate registration without a session ($locale)", async ({
    locale, open, title, emailLabel, passwordLabel, message,
  }) => {
    localStorage.setItem("sts.lang", locale);
    authReply = problem(409, "EMAIL_TAKEN");
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: open }));
    const email = "qa-duplicate@example.com";
    const password = "QA fixture password";
    fireEvent.change(screen.getByLabelText(emailLabel), { target: { value: email } });
    fireEvent.change(screen.getByLabelText(passwordLabel), { target: { value: password } });
    fireEvent.click(screen.getByRole("button", { name: title }));

    expect((await screen.findByRole("alert")).textContent).toBe(message);
    expect(calls).toEqual([
      { url: "/auth/register", method: "POST", auth: undefined, body: { email, password } },
    ]);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(title);
    expect((screen.getByRole("button", { name: title }) as HTMLButtonElement).disabled).toBe(false);
    expect(getSession()).toBeNull();
    expect(localStorage.getItem("sts.session")).toBeNull();
  });

  it("checks the input before calling the server", async () => {
    renderApp();
    fill("not-an-email", "12345678");
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByRole("alert").textContent).toBe("Enter a valid e-mail address.");
    expect(document.activeElement).toBe(screen.getByLabelText("E-mail address"));
    fill("a@example.com", "1234567");
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByRole("alert").textContent).toBe("The password must be 8 to 128 characters long.");
    expect(calls).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Show" }));
    expect(screen.getByLabelText("Password").getAttribute("type")).toBe("text");
    fireEvent.click(screen.getByRole("button", { name: "Hide" }));
    expect(screen.getByLabelText("Password").getAttribute("type")).toBe("password");
  });

  it.each([
    [problem(401, "INVALID_CREDENTIALS"), "The e-mail address or password is incorrect."],
    [problem(409, "EMAIL_TAKEN"), "An account with this e-mail address already exists. Sign in instead."],
    [problem(429, "TOO_MANY_ATTEMPTS"), "Too many failed attempts. Try again in 15 minutes."],
    [problem(400, "INVALID_INPUT"), "Check the e-mail address and the password."],
    [problem(500, "INTERNAL_ERROR"), "Something went wrong. Please try again."],
    ["network" as Reply, "Could not reach the server. Check your connection and try again."],
  ])("shows a clear message for %j", async (reply, message) => {
    authReply = reply;
    renderApp();
    fill("a@example.com", "12345678");
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect((await screen.findByRole("alert")).textContent).toBe(message);
    expect(getSession()).toBeNull();
    expect((screen.getByRole("button", { name: "Sign in" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("is in Turkish when the app is", () => {
    localStorage.setItem("sts.lang", "tr-TR");
    renderApp();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Giriş yap");
    expect(screen.getByLabelText("Şifre")).not.toBeNull();
  });
});

describe("session", () => {
  it("FE-AUTH-01 (S3-AUTH-01): restores a stored session and shows only B's subscription after switching accounts", async () => {
    // Arrange
    signIn({ token: "tok-a", email: "a@example.com" });
    renderApp();
    await screen.findByTestId("total");
    fireEvent.click(screen.getByRole("button", { name: "Subscriptions" }));
    await screen.findByText("Spotify");

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Sign in");
    expect(localStorage.getItem("sts.session")).toBeNull();
    expect(screen.queryByText("Spotify")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull(); // a normal sign-out is not "expired"
    authReply = ok("tok-b", "b@example.com");
    fill("b@example.com", "12345678");
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await screen.findByRole("button", { name: "Sign out" });
    await waitFor(() => expect(calls.some((c) => c.auth === "Bearer tok-b" && c.url === "/subscriptions")).toBe(true));
    expect(screen.getByRole("button", { name: "Dashboard" }).getAttribute("aria-current")).toBe("page"); // fresh workspace
    fireEvent.click(screen.getByRole("button", { name: "Subscriptions" }));

    // Assert
    expect(await screen.findByRole("heading", { name: "QA Cloud B" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Spotify" })).toBeNull();
  });

  it("FE-AUTH-02: ignores a late subscription response from the signed-out account", async () => {
    // Arrange
    let deliverA!: (response: Response) => void;
    const delayedA = new Promise<Response>((resolve) => { deliverA = resolve; });
    const requests = vi.fn((url: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (url === "/subscriptions" && headers.get("Authorization") === "Bearer tok-a") return delayedA;
      return fakeFetch(url, init);
    });
    vi.stubGlobal("fetch", requests);
    signIn({ token: "tok-a", email: "a@example.com" });
    renderApp();
    expect(requests).toHaveBeenCalledWith("/subscriptions", expect.objectContaining({
      headers: expect.objectContaining({ Authorization: "Bearer tok-a" }),
    }));

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    authReply = ok("tok-b", "b@example.com");
    fill("b@example.com", "12345678");
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await screen.findByTestId("total");
    fireEvent.click(screen.getByRole("button", { name: "Subscriptions" }));
    await screen.findByRole("heading", { name: "QA Cloud B" });
    const response = Response.json(subsByToken["tok-a"]);
    const readBody = vi.spyOn(response, "text");
    await act(async () => { deliverA(response); });

    // Assert
    expect(readBody).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "QA Cloud B" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Spotify" })).toBeNull();
    expect(getSession()?.token).toBe("tok-b");
  });

  it("FE-NOT-02: loads the new account's own notification preferences", async () => {
    // Arrange
    const requests = vi.fn((url: string, init?: RequestInit) => {
      if (url === "/notifications/settings") {
        const isA = new Headers(init?.headers).get("Authorization") === "Bearer tok-a";
        return Promise.resolve(Response.json({
          email: isA ? "alerts-a@example.com" : "alerts-b@example.com",
          emailEnabled: isA, daysBefore: isA ? [1] : [7], locale: "en-US",
        }));
      }
      return fakeFetch(url, init);
    });
    vi.stubGlobal("fetch", requests);
    signIn({ token: "tok-a", email: "a@example.com" });
    renderApp();
    await screen.findByTestId("total");
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    const accountA = within(await screen.findByRole("dialog", { name: "Reminders" }));
    await waitFor(() => expect(accountA.getByLabelText<HTMLInputElement>("E-mail address").value).toBe("alerts-a@example.com"));
    expect(accountA.getByLabelText<HTMLInputElement>("Remind me by e-mail").checked).toBe(true);
    expect(accountA.getByLabelText<HTMLInputElement>("1 day before").checked).toBe(true);

    // Act
    fireEvent.click(accountA.getByRole("button", { name: "Cancel" }));
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    authReply = ok("tok-b", "b@example.com");
    fill("b@example.com", "12345678");
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await screen.findByTestId("total");
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));

    // Assert
    const accountB = within(await screen.findByRole("dialog", { name: "Reminders" }));
    await waitFor(() => expect(accountB.getByLabelText<HTMLInputElement>("E-mail address").value).toBe("alerts-b@example.com"));
    expect(accountB.getByLabelText<HTMLInputElement>("Remind me by e-mail").checked).toBe(false);
    expect(accountB.getByLabelText<HTMLInputElement>("1 day before").checked).toBe(false);
    expect(accountB.getByLabelText<HTMLInputElement>("7 days before").checked).toBe(true);
  });

  it("goes back to sign-in with a notice when the server no longer accepts the token", async () => {
    signIn({ token: "revoked", email: "a@example.com" });
    renderApp();
    expect((await screen.findByText("Your session has ended. Please sign in again.")).getAttribute("role")).toBe("status");
    expect(getSession()).toBeNull();
  });

  it("ignores a broken stored session", () => {
    localStorage.setItem("sts.session", "{not json");
    renderApp();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Sign in");
    localStorage.setItem("sts.session", JSON.stringify({ token: 5 }));
    expect(getSession()).toBeNull();
  });

  it("fills the reminder e-mail with the account address", async () => {
    signIn({ token: "tok-a", email: "furkan@example.com" });
    renderApp();
    await screen.findByTestId("total");
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    await waitFor(() => expect((screen.getByLabelText("E-mail address") as HTMLInputElement).value).toBe("furkan@example.com"));
  });
});

// Forgot password (contract v0.7.0): requestPasswordReset (202, no body) and resetPassword (AuthResult).
describe("forgot password", () => {
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("sends a reset link and shows the same message for any address", async () => {
    authReply = { status: 202 };
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Reset your password");
    expect(document.title).toBe("Reset your password · Subscription Tracking System");
    expect(screen.queryByLabelText("Password")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(screen.getByRole("alert").textContent).toBe("Enter a valid e-mail address.");
    expect(calls).toHaveLength(0);
    fireEvent.change(screen.getByLabelText("E-mail address"), { target: { value: " who@example.com " } });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    const sent = await screen.findByRole("status");
    expect(sent.textContent).toContain("If an account exists for who@example.com");
    expect(calls).toEqual([{ url: "/auth/forgot-password", method: "POST", auth: undefined, body: { email: "who@example.com" } }]);
    expect(getSession()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Back to sign in" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Sign in");
  });

  it("says so when the server cannot be reached", async () => {
    authReply = "network";
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    fireEvent.change(screen.getByLabelText("E-mail address"), { target: { value: "a@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/server/i);
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("button", { name: "Send reset link" })).toBeTruthy();
  });

  it("opens the reset form from the link, hides the token and signs in with the new password", async () => {
    window.history.replaceState(null, "", "/?reset=abcdefghijklmnopqrstuvwxyz012345&x=1#top");
    authReply = ok("tok-a", "furkan@example.com");
    renderApp();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Set a new password");
    expect(window.location.search).toBe("?x=1");
    expect(window.location.hash).toBe("#top");
    expect(screen.queryByLabelText("E-mail address")).toBeNull();
    expect(screen.getByLabelText("New password").getAttribute("autocomplete")).toBe("new-password");
    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "new secret 1" } });
    fireEvent.change(screen.getByLabelText("Repeat the new password"), { target: { value: "new secret 2" } });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));
    expect(screen.getByRole("alert").textContent).toBe("The two passwords are not the same.");
    expect(calls).toHaveLength(0);
    fireEvent.change(screen.getByLabelText("Repeat the new password"), { target: { value: "new secret 1" } });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));
    await screen.findByTestId("total");
    expect(calls[0]).toEqual({ url: "/auth/reset-password", method: "POST", auth: undefined, body: { token: "abcdefghijklmnopqrstuvwxyz012345", password: "new secret 1" } });
    expect(getSession()).toEqual({ token: "tok-a", email: "furkan@example.com" });
  });

  it("explains a used or expired link and offers a new one", async () => {
    window.history.replaceState(null, "", "/?reset=abcdefghijklmnopqrstuvwxyz012345");
    authReply = problem(400, "INVALID_RESET_TOKEN");
    renderApp();
    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "new secret 1" } });
    fireEvent.change(screen.getByLabelText("Repeat the new password"), { target: { value: "new secret 1" } });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("This reset link is invalid, already used or expired.");
    fireEvent.click(within(alert).getByRole("button", { name: "Request a new link" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Reset your password");
    expect(getSession()).toBeNull();
  });

  it("opens the reset form even when this browser is still signed in, and replaces the session", async () => {
    signIn({ token: "tok-b", email: "old@example.com" });
    window.history.replaceState(null, "", "/?reset=abcdefghijklmnopqrstuvwxyz012345");
    authReply = ok("tok-a", "furkan@example.com");
    renderApp();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Set a new password");
    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "new secret 1" } });
    fireEvent.change(screen.getByLabelText("Repeat the new password"), { target: { value: "new secret 1" } });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));
    await screen.findByTestId("total");
    expect(getSession()?.token).toBe("tok-a");
  });

  it("goes back to the signed-in workspace when the reset is left", async () => {
    signIn({ token: "tok-b", email: "old@example.com" });
    window.history.replaceState(null, "", "/?reset=abcdefghijklmnopqrstuvwxyz012345");
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Back to sign in" }));
    await screen.findByTestId("total");
    expect(getSession()?.token).toBe("tok-b");
  });

  it("#140: opens the reset form under React StrictMode (as main.tsx renders the app)", async () => {
    window.history.replaceState(null, "", "/?reset=abcdefghijklmnopqrstuvwxyz012345");
    render(<StrictMode><I18nProvider><App /></I18nProvider></StrictMode>);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Set a new password");
    expect(window.location.search).toBe("");
    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "new secret 1" } });
    fireEvent.change(screen.getByLabelText("Repeat the new password"), { target: { value: "new secret 1" } });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));
    await screen.findByTestId("total");
    expect(calls[0]?.body).toEqual({ token: "abcdefghijklmnopqrstuvwxyz012345", password: "new secret 1" });
  });

  it("#141: Request a new link keeps the e-mail form when this browser is still signed in", async () => {
    signIn({ token: "tok-b", email: "old@example.com" });
    window.history.replaceState(null, "", "/?reset=abcdefghijklmnopqrstuvwxyz012345");
    authReply = problem(400, "INVALID_RESET_TOKEN");
    render(<StrictMode><I18nProvider><App /></I18nProvider></StrictMode>);
    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "new secret 1" } });
    fireEvent.change(screen.getByLabelText("Repeat the new password"), { target: { value: "new secret 1" } });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));
    fireEvent.click(within(await screen.findByRole("alert")).getByRole("button", { name: "Request a new link" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Reset your password");
    expect(screen.getByLabelText("E-mail address")).toBeTruthy();
    expect(screen.queryByTestId("total")).toBeNull();
    authReply = { status: 202 };
    fireEvent.change(screen.getByLabelText("E-mail address"), { target: { value: "old@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    await screen.findByRole("status");
    expect(getSession()?.token).toBe("tok-b");
    fireEvent.click(screen.getByRole("button", { name: "Back to sign in" }));
    await screen.findByTestId("total");
  });
});
