import { useCallback, useEffect, useRef, useState } from "react";
import { ApiProblem, NetworkError, api } from "./api/client";
import type { Currency, DashboardSummary, Subscription } from "./api/types";
import { useI18n } from "./i18n";

export type LoadError = { kind: "api"; code: string; title: string; detail: string } | { kind: "network" };

export const toLoadError = (e: unknown): LoadError =>
  e instanceof ApiProblem
    ? { kind: "api", code: e.problem.code, title: e.problem.title, detail: e.problem.detail ?? "" }
    : { kind: "network" };

/**
 * Loads the list and the dashboard summary together (US-03, FR-08); call refresh() after every
 * successful write so the dashboard total never goes stale. Only the newest request may update the
 * state, so a slow response for an old language or base currency cannot overwrite a newer one.
 */
export function useSubscriptionData(base: Currency) {
  const { locale } = useI18n();
  const [subs, setSubs] = useState<Subscription[] | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<LoadError | null>(null);
  const latest = useRef(0);

  /** Resolves to true when both requests succeeded. */
  const refresh = useCallback(async (): Promise<boolean> => {
    const id = ++latest.current;
    try {
      const [s, l] = await Promise.all([api.getDashboardSummary(locale, base), api.listSubscriptions(locale)]);
      if (id !== latest.current) return true;
      setSummary(s);
      setSubs(l);
      setError(null);
      return true;
    } catch (e) {
      if (!(e instanceof ApiProblem || e instanceof NetworkError)) throw e;
      if (id === latest.current) setError(toLoadError(e));
      return false;
    }
  }, [locale, base]);

  useEffect(() => { void refresh(); }, [refresh]);
  return { subs, summary, error, setError, refresh };
}
