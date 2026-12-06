import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { Currency, Simulation, Subscription } from "../api/types";
import { toLoadError, type LoadError } from "../hooks";
import { useI18n } from "../i18n";
import { todayKey } from "../lib/dates";
import { formatMoney } from "../lib/money";

/** #102: a subscription still in its free trial has not been charged yet. */
const inTrial = (s: Subscription, today: string) => !!s.trialEndsAt && s.trialEndsAt.slice(0, 10) >= today;

/**
 * Feature 6: scenario simulator. The user switches off subscriptions and sees the new monthly and
 * yearly totals and the saving from POST /dashboard/simulation. Nothing is stored.
 *
 * #102 (SRS v0.6 clarification): switching off a subscription that is still in its free trial is not
 * money saved. Its next charge is shown as an avoided future charge, and the saving row only counts
 * subscriptions that are already charged. The totals still come from the API (no client-side maths).
 */
export function SimulatorView({ subs, base, onError, initialOff = [] }: { subs: Subscription[]; base: Currency; onError: (e: LoadError) => void; initialOff?: string[] }) {
  const { t, locale } = useI18n();
  const active = subs.filter((s) => s.status === "ACTIVE");
  const [off, setOff] = useState<string[]>(initialOff);
  const [result, setResult] = useState<Simulation | null>(null);
  const [saving, setSaving] = useState<Simulation | null>(null);
  const today = todayKey();
  const money = (n: number) => formatMoney(n, locale, base);
  // Ids of subscriptions that were deleted or paused meanwhile are dropped from the scenario.
  const excluded = off.filter((id) => active.some((s) => s.id === id));
  const key = excluded.join(",");
  const trials = active.filter((s) => excluded.includes(s.id) && inTrial(s, today));
  const paidKey = excluded.filter((id) => !trials.some((s) => s.id === id)).join(",");

  useEffect(() => {
    let live = true;
    const ids = (k: string) => (k ? k.split(",") : []);
    // The paid-only request goes first, so the last request always carries the full scenario.
    const paid = paidKey === key ? null : api.simulateDashboard(locale, base, ids(paidKey));
    const all = api.simulateDashboard(locale, base, ids(key));
    Promise.all([all, paid ?? all]).then(([a, p]) => { if (live) { setResult(a); setSaving(p); } }, (e) => { if (live) onError(toLoadError(e)); });
    return () => { live = false; };
  }, [key, paidKey, base, locale, onError]);

  if (active.length === 0) return <div className="card empty"><p>{t("simulator.empty")}</p></div>;
  const toggle = (id: string) => setOff((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
  return (
    <section className="grid two sim">
      <article className="card">
        <h2 className="section-title" id="sim-list">{t("simulator.listLabel")}</h2>
        <ul className="plain sim-list" aria-labelledby="sim-list">
          {active.map((s) => (
            <li key={s.id} className="sim-row">
              <label className="switch">
                <input type="checkbox" role="switch" checked={excluded.includes(s.id)} onChange={() => toggle(s.id)} />
                <span className="switch-ui" aria-hidden="true" />
                <span className="sim-name">{s.name}</span>
              </label>
              <span className="sim-price">
                {inTrial(s, today) && <small className="sim-trial">{t("simulator.trialTag")} · </small>}
                {formatMoney(s.price, locale, s.currency)} <small>{t(s.billingCycle === "YEARLY" ? "cycle.perYear" : "cycle.perMonth")}</small>
              </span>
            </li>
          ))}
        </ul>
        {excluded.length > 0 && <button type="button" className="btn ghost small" onClick={() => setOff([])}>{t("simulator.reset")}</button>}
      </article>
      <article className="card sim-result" aria-live="polite">
        {result && saving && (
          <>
            <table className="sim-table">
              <thead><tr><th scope="col"><span className="sr-only">-</span></th><th scope="col">{t("simulator.monthly")}</th><th scope="col">{t("simulator.yearly")}</th></tr></thead>
              <tbody>
                <tr><th scope="row">{t("simulator.now")}</th><td>{money(result.current.monthly)}</td><td>{money(result.current.yearly)}</td></tr>
                <tr><th scope="row">{t("simulator.after")}</th><td>{money(result.simulated.monthly)}</td><td>{money(result.simulated.yearly)}</td></tr>
                {(paidKey || !key) && <tr className="sim-saving"><th scope="row">{t("simulator.saving")}</th><td data-testid="sim-month">{money(saving.monthlySaving)}</td><td data-testid="sim-year">{money(saving.yearlySaving)}</td></tr>}
              </tbody>
            </table>
            {trials.length > 0 && (
              <ul className="plain sim-avoided" data-testid="sim-avoided">
                {trials.map((s) => <li key={s.id}>{t("simulator.trialAvoided", { name: s.name, amount: formatMoney(s.price, locale, s.currency) })}</li>)}
              </ul>
            )}
            {trials.length > 0 && <p className="help">{t("simulator.trialNote")}</p>}
            {excluded.length === 0 && <p className="help">{t("simulator.none")}</p>}
          </>
        )}
      </article>
    </section>
  );
}
