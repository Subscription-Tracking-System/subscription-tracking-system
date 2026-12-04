import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSession, signIn, signOut, signOutReason } from "../lib/session";
import { ApiProblem, NetworkError, api } from "./client";

const respond = (status: number, body: string | null, type = "application/json") =>
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response(body, { status, headers: { "Content-Type": type } }))));
afterEach(() => vi.unstubAllGlobals());
beforeEach(() => signIn({ token: "tok-1", email: "a@example.com" }));

describe("API client", () => {
  it("sends the token, the exact Accept-Language and JSON for writes", async () => {
    const fetch = vi.fn((_url: string, _init?: RequestInit) => Promise.resolve(new Response(JSON.stringify({ id: "SUB-1" }), { status: 201 })));
    vi.stubGlobal("fetch", fetch);
    await api.createSubscription("tr-TR", { name: "A", price: 1, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z" });
    const [url, init] = fetch.mock.calls[0]!;
    const headers = init!.headers as Record<string, string>;
    expect(url).toBe("/subscriptions");
    expect(init!.method).toBe("POST");
    expect(headers["Accept-Language"]).toBe("tr-TR");
    expect(headers.Authorization).toBe("Bearer tok-1");
    expect(headers["Content-Type"]).toBe("application/json");
  });

  it("encodes ids and query values", async () => {
    const fetch = vi.fn((_url: string) => Promise.resolve(new Response(null, { status: 204 })));
    vi.stubGlobal("fetch", fetch);
    await api.deleteSubscription("en-US", "a/b c");
    expect(fetch.mock.calls[0]![0]).toBe("/subscriptions/a%2Fb%20c");
  });

  it("turns an RFC 9457 problem into ApiProblem", async () => {
    respond(409, JSON.stringify({ type: "about:blank", title: "Conflict", status: 409, code: "DUPLICATE_SUBSCRIPTION", detail: "x" }), "application/problem+json");
    await expect(api.listSubscriptions("en-US")).rejects.toBeInstanceOf(ApiProblem);
  });

  it("treats an HTML error page or an empty error as a connection problem, not a crash", async () => {
    respond(502, "<html>Bad Gateway</html>", "text/html");
    await expect(api.listSubscriptions("en-US")).rejects.toBeInstanceOf(NetworkError);
    respond(500, null);
    await expect(api.listSubscriptions("en-US")).rejects.toBeInstanceOf(NetworkError);
    respond(200, "<html>index</html>", "text/html");
    await expect(api.getDashboardSummary("en-US", "TRY")).rejects.toBeInstanceOf(NetworkError);
  });

  it("treats a failed fetch as NetworkError", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))));
    await expect(api.listSubscriptions("en-US")).rejects.toBeInstanceOf(NetworkError);
  });

  it("signs in and up without a token and sends no Authorization when signed out", async () => {
    signOut();
    const fetch = vi.fn((_url: string, _init?: RequestInit) => Promise.resolve(new Response(JSON.stringify({ token: "t", expiresAt: "x", user: { id: "u", email: "a@b.co" } }), { status: 200 })));
    vi.stubGlobal("fetch", fetch);
    await api.login("en-US", { email: "a@b.co", password: "12345678" });
    await api.register("tr-TR", { email: "a@b.co", password: "12345678" });
    expect(fetch.mock.calls.map(([u, i]) => [u, i!.method, (i!.headers as Record<string, string>).Authorization])).toEqual([
      ["/auth/login", "POST", undefined], ["/auth/register", "POST", undefined],
    ]);
  });

  it("signs out when the token is no longer accepted, but not on a wrong password", async () => {
    respond(401, JSON.stringify({ type: "about:blank", title: "Unauthorized", status: 401, code: "INVALID_CREDENTIALS" }), "application/problem+json");
    await expect(api.login("en-US", { email: "a@b.co", password: "12345678" })).rejects.toBeInstanceOf(ApiProblem);
    expect(getSession()).not.toBeNull();
    respond(401, JSON.stringify({ type: "about:blank", title: "Unauthorized", status: 401, code: "UNAUTHORIZED" }), "application/problem+json");
    await expect(api.me("en-US")).rejects.toBeInstanceOf(ApiProblem);
    expect([getSession(), signOutReason()]).toEqual([null, "expired"]);
    signIn({ token: "tok-2", email: null });
    expect(signOutReason()).toBeNull();
  });
});
