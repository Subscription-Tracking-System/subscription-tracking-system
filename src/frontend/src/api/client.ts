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
  let data: unknown;
  try {
    const text = await res.text();
    data = text ? JSON.parse(text) : undefined;
  } catch {
    // Not JSON, e.g. an HTML error page from a proxy or host: the API was not reached properly.
    throw new NetworkError(`unreadable response (HTTP ${res.status})`);
  }
  if (!res.ok) {
    if (isProblem(data)) throw new ApiProblem(data);
    throw new NetworkError(`HTTP ${res.status} without a problem body`);
  }
  return data as T;
}

const isProblem = (v: unknown): v is Problem =>
  typeof v === "object" && v !== null && typeof (v as Problem).code === "string" && typeof (v as Problem).status === "number";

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
