import type { Currency, DashboardSummary, Locale, NewSubscription, Problem, Subscription, SubscriptionStatus, UpdateSubscription } from "./types";

/** Local auth stub token (docs/sprint-1/auth-stub.md). Development only. */
const TOKEN = import.meta.env.VITE_API_TOKEN ?? "test-token-user-1";
const BASE = import.meta.env.VITE_API_BASE ?? "";

export class ApiProblem extends Error {
  constructor(public readonly problem: Problem) {
    super(problem.code);
  }
}
export class NetworkError extends Error {}

async function call<T>(locale: Locale, method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        "Accept-Language": locale,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new NetworkError("network");
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const data = text ? JSON.parse(text) : undefined;
  if (!res.ok) throw new ApiProblem(data as Problem);
  return data as T;
}

/** One function per operationId in api/openapi.yaml. */
export const api = {
  listSubscriptions: (l: Locale, status?: SubscriptionStatus) =>
    call<Subscription[]>(l, "GET", `/subscriptions${status ? `?status=${status}` : ""}`),
  createSubscription: (l: Locale, b: NewSubscription) => call<Subscription>(l, "POST", "/subscriptions", b),
  getSubscription: (l: Locale, id: string) => call<Subscription>(l, "GET", `/subscriptions/${encodeURIComponent(id)}`),
  updateSubscription: (l: Locale, id: string, b: UpdateSubscription) =>
    call<Subscription>(l, "PATCH", `/subscriptions/${encodeURIComponent(id)}`, b),
  deleteSubscription: (l: Locale, id: string) => call<void>(l, "DELETE", `/subscriptions/${encodeURIComponent(id)}`),
  getDashboardSummary: (l: Locale, baseCurrency: Currency) =>
    call<DashboardSummary>(l, "GET", `/dashboard/summary?baseCurrency=${baseCurrency}`),
};
