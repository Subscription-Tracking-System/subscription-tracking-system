import { useCallback, useEffect, useRef, useState } from "react";
import { ApiProblem, NetworkError, api } from "./api/client";
import type { Budget, Currency, DashboardSummary, Forecast, Insight, Subscription } from "./api/types";
import { useI18n } from "./i18n";

export type LoadError = { kind: "api"; code: string; title: string; detail: string } | { kind: "network" };

export const toLoadError = (e: unknown): LoadError =>
  e instanceof ApiProblem
    ? { kind: "api", code: e.problem.code, title: e.problem.title, detail: e.problem.detail ?? "" }
    : { kind: "network" };

export interface AppData {
  subs: Subscription[];
  summary: DashboardSummary;
  forecast: Forecast;
  insights: Insight[];
  budget: Budget | null;
}

/**
 * Loads everything the screens show in one go: list, dashboard summary (US-03, FR-08), 12-month
 * forecast (calendar and forecast chart), savings insights and the budget. Call refresh() after every
 * successful write so nothing on screen goes stale. Only the newest request may update the state, so
 * a slow response for an old language or base currency cannot overwrite a newer one.
 */
export function useSubscriptionData(base: Currency) {
  const { locale } = useI18n();
  const [data, setData] = useState<AppData | null>(null);
  const [error, setError] = useState<LoadError | null>(null);
  const latest = useRef(0);

  /** Resolves to true when every request succeeded. */
  const refresh = useCallback(async (): Promise<boolean> => {
    const id = ++latest.current;
    try {
      const [summary, subs, forecast, insights] = await Promise.all([
        api.getDashboardSummary(locale, base),
        api.listSubscriptions(locale),
        api.getForecast(locale, base, 12),
        api.listInsights(locale, base),
      ]);
      // The summary says whether a budget exists; only then is the budget itself (amount and its own
      // currency, for the edit dialog) requested, so the browser never logs an expected 404.
      const budget = summary.budget ? await api.getBudget(locale) : null;
      if (id !== latest.current) return true;
      setData({ summary, subs, forecast, insights, budget });
      setError(null);
      return true;
    } catch (e) {
      if (!(e instanceof ApiProblem || e instanceof NetworkError)) throw e;
      if (id === latest.current) setError(toLoadError(e));
      return false;
    }
  }, [locale, base]);

  useEffect(() => { void refresh(); }, [refresh]);
  return { data, subs: data?.subs ?? null, summary: data?.summary ?? null, error, setError, refresh };
}
