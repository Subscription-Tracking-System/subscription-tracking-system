import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { Currency, Simulation, Subscription } from "../api/types";
import { toLoadError, type LoadError } from "../hooks";
import { useI18n } from "../i18n";
import { formatMoney } from "../lib/money";

/**
 * Feature 6: scenario simulator. The user switches off subscriptions and sees the new monthly and
 * yearly totals and the saving from POST /dashboard/simulation. Nothing is stored.
 */
export function SimulatorView({ subs, base, onError }: { subs: Subscription[]; base: Currency; onError: (e: LoadError) => void }) {
  const { t, locale } = useI18n();
  const active = subs.filter((s) => s.status === "ACTIVE");
  const [off, setOff] = useState<string[]>([]);
  const [result, setResult] = useState<Simulation | null>(null);
  const money = (n: number) => formatMoney(n, locale, base);
  // Ids of subscriptions that were deleted or paused meanwhile are dropped from the scenario.
  const excluded = off.filter((id) => active.some((s) => s.id === id));
  const key = excluded.join(",");

  useEffect(() => {
    let live = true;
    api.simulateDashboard(locale, base, key ? key.split(",") : []).then((r) => { if (live) setResult(r); }, (e) => { if (live) onError(toLoadError(e)); });
    return () => { live = false; };
  }, [key, base, locale, onError]);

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
              <span className="sim-price">{formatMoney(s.price, locale, s.currency)} <small>{t(s.billingCycle === "YEARLY" ? "cycle.perYear" : "cycle.perMonth")}</small></span>
            </li>
          ))}
        </ul>
        {excluded.length > 0 && <button type="button" className="btn ghost small" onClick={() => setOff([])}>{t("simulator.reset")}</button>}
      </article>
      <article className="card sim-result" aria-live="polite">
        {result && (
          <>
            <table className="sim-table">
              <thead><tr><th scope="col"><span className="sr-only">-</span></th><th scope="col">{t("simulator.monthly")}</th><th scope="col">{t("simulator.yearly")}</th></tr></thead>
              <tbody>
                <tr><th scope="row">{t("simulator.now")}</th><td>{money(result.current.monthly)}</td><td>{money(result.current.yearly)}</td></tr>
                <tr><th scope="row">{t("simulator.after")}</th><td>{money(result.simulated.monthly)}</td><td>{money(result.simulated.yearly)}</td></tr>
                <tr className="sim-saving"><th scope="row">{t("simulator.saving")}</th><td data-testid="sim-month">{money(result.monthlySaving)}</td><td data-testid="sim-year">{money(result.yearlySaving)}</td></tr>
              </tbody>
            </table>
            {excluded.length === 0 && <p className="help">{t("simulator.none")}</p>}
          </>
        )}
      </article>
    </section>
  );
}
