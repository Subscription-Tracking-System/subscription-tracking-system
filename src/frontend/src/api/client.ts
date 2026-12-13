import type { Budget, Currency, NotificationSettings, NotificationSettingsUpdate, TestNotificationResult, DashboardSummary, Forecast, Insight, Locale, NewSubscription, Problem, Simulation, Subscription, SubscriptionStatus, UpdateSubscription } from "./types";

import { getToken, signOut } from "../lib/session";
import type { AuthResult, CurrentUser, Credentials } from "./types";

const BASE = import.meta.env.VITE_API_BASE ?? "";

export class ApiProblem extends Error {
  constructor(public readonly problem: Problem) {
    super(problem.code);
  }
}
export class NetworkError extends Error {}

async function call<T>(locale: Locale, method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  const token = getToken();
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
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
    // The session token expired or is no longer accepted: back to the sign-in screen.
    if (isProblem(data) && data.code === "UNAUTHORIZED" && token && token === getToken()) signOut("expired");
    if (isProblem(data)) throw new ApiProblem(data);
    throw new NetworkError(`HTTP ${res.status} without a problem body`);
  }
  return data as T;
}

const isProblem = (v: unknown): v is Problem =>
  typeof v === "object" && v !== null && typeof (v as Problem).code === "string" && typeof (v as Problem).status === "number";

/** One function per operationId in api/openapi.yaml. */
export const api = {
  // contract v0.6.0: local accounts
  register: (l: Locale, c: Credentials) => call<AuthResult>(l, "POST", "/auth/register", c),
  login: (l: Locale, c: Credentials) => call<AuthResult>(l, "POST", "/auth/login", c),
  me: (l: Locale) => call<CurrentUser>(l, "GET", "/auth/me"),
  // contract v0.7.0: forgot password
  requestPasswordReset: (l: Locale, email: string) => call<void>(l, "POST", "/auth/forgot-password", { email }),
  resetPassword: (l: Locale, token: string, password: string) => call<AuthResult>(l, "POST", "/auth/reset-password", { token, password }),
  listSubscriptions: (l: Locale, status?: SubscriptionStatus) =>
    call<Subscription[]>(l, "GET", `/subscriptions${status ? `?status=${status}` : ""}`),
  createSubscription: (l: Locale, b: NewSubscription) => call<Subscription>(l, "POST", "/subscriptions", b),
  getSubscription: (l: Locale, id: string) => call<Subscription>(l, "GET", `/subscriptions/${encodeURIComponent(id)}`),
  updateSubscription: (l: Locale, id: string, b: UpdateSubscription) =>
    call<Subscription>(l, "PATCH", `/subscriptions/${encodeURIComponent(id)}`, b),
  deleteSubscription: (l: Locale, id: string) => call<void>(l, "DELETE", `/subscriptions/${encodeURIComponent(id)}`),
  getDashboardSummary: (l: Locale, baseCurrency: Currency) =>
    call<DashboardSummary>(l, "GET", `/dashboard/summary?baseCurrency=${baseCurrency}`),
  // contract v0.5.0
  getForecast: (l: Locale, baseCurrency: Currency, months = 12) =>
    call<Forecast>(l, "GET", `/dashboard/forecast?baseCurrency=${baseCurrency}&months=${months}`),
  simulateDashboard: (l: Locale, baseCurrency: Currency, excludeIds: string[]) =>
    call<Simulation>(l, "POST", "/dashboard/simulation", { baseCurrency, excludeIds }),
  listInsights: (l: Locale, baseCurrency: Currency) => call<Insight[]>(l, "GET", `/dashboard/insights?baseCurrency=${baseCurrency}`),
  /** Resolves to null when no budget is set (404 BUDGET_NOT_FOUND). */
  getBudget: async (l: Locale): Promise<Budget | null> => {
    try {
      return await call<Budget>(l, "GET", "/budget");
    } catch (e) {
      if (e instanceof ApiProblem && e.problem.code === "BUDGET_NOT_FOUND") return null;
      throw e;
    }
  },
  setBudget: (l: Locale, b: Budget) => call<Budget>(l, "PUT", "/budget", b),
  deleteBudget: (l: Locale) => call<void>(l, "DELETE", "/budget"),
  // e-mail reminders (#69)
  getNotificationSettings: (l: Locale) => call<NotificationSettings>(l, "GET", "/notifications/settings"),
  updateNotificationSettings: (l: Locale, s: NotificationSettingsUpdate) => call<NotificationSettings>(l, "PUT", "/notifications/settings", s),
  sendTestNotification: (l: Locale) => call<TestNotificationResult>(l, "POST", "/notifications/test"),
};
