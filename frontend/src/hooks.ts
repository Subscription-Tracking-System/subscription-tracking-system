import { useCallback, useEffect, useState } from "react";
import { ApiProblem, NetworkError, api } from "./api/client";
import type { Currency, DashboardSummary, Subscription } from "./api/types";
import { useI18n } from "./i18n";

export type LoadError = { kind: "api"; code: string; title: string; detail: string } | { kind: "network" };

export const toLoadError = (e: unknown): LoadError =>
  e instanceof ApiProblem
    ? { kind: "api", code: e.problem.code, title: e.problem.title, detail: e.problem.detail ?? "" }
    : { kind: "network" };

/** Loads the list and the dashboard summary together; call refresh() after every successful write. */
export function useSubscriptionData(base: Currency) {
  const { locale } = useI18n();
  const [subs, setSubs] = useState<Subscription[] | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<LoadError | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [s, l] = await Promise.all([api.getDashboardSummary(locale, base), api.listSubscriptions(locale)]);
      setSummary(s);
      setSubs(l);
      setError(null);
    } catch (e) {
      if (e instanceof ApiProblem || e instanceof NetworkError) setError(toLoadError(e));
      else throw e;
    }
  }, [locale, base]);

  useEffect(() => { void refresh(); }, [refresh]);
  return { subs, summary, error, setError, refresh };
}
