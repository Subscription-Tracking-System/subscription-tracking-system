import type { Budget, Forecast, Insight } from "../api/types";

/** Defaults for the v0.5.0 endpoints in component tests that fake fetch: empty forecast, no insights, no budget. */
export const emptyForecast: Forecast = { baseCurrency: "TRY", months: [{ month: "2026-12", total: 0, payments: [] }], total: 0 };

export interface FakeState { forecast?: Forecast; insights?: Insight[]; budget?: Budget | null }

export function v05Route(url: string, init: RequestInit = {}, state: FakeState = {}): Promise<Response> | undefined {
  const method = init.method ?? "GET";
  const json = (status: number, body?: unknown) => Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status }));
  if (url.startsWith("/dashboard/forecast")) return json(200, state.forecast ?? emptyForecast);
  if (url.startsWith("/dashboard/insights")) return json(200, state.insights ?? []);
  if (url === "/notifications/settings" && method === "GET") return json(200, { email: null, emailEnabled: false, daysBefore: [1, 3, 7], locale: "en-US" });
  if (url === "/dashboard/simulation") {
    const b = JSON.parse(init.body as string) as { baseCurrency: string; excludeIds: string[] };
    const totals = { monthly: 100, yearly: 1200, activeSubscriptionsCount: 1 };
    return json(200, { baseCurrency: b.baseCurrency, current: totals, simulated: totals, monthlySaving: 0, yearlySaving: 0 });
  }
  if (url === "/budget" && method === "GET") {
    return state.budget
      ? json(200, state.budget)
      : json(404, { type: "about:blank", title: "Not Found", status: 404, code: "BUDGET_NOT_FOUND", detail: "No monthly budget has been set." });
  }
  return undefined;
}
