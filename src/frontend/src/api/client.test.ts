import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiProblem, NetworkError, api } from "./client";

const respond = (status: number, body: string | null, type = "application/json") =>
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response(body, { status, headers: { "Content-Type": type } }))));
afterEach(() => vi.unstubAllGlobals());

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
    expect(headers.Authorization).toMatch(/^Bearer \S+$/);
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
});
