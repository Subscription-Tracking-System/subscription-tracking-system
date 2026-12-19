import { useRef, useState } from "react";
import { ApiProblem } from "../api/client";
import { localDetailKey } from "../api/problemText";
import { CURRENCIES, type BillingCycle, type Currency, type NewSubscription } from "../api/types";
import { useI18n, type MessageKey } from "../i18n";
import { CATALOG, searchCatalog, type CatalogService } from "../lib/catalog";
import { parsePrice, toRenewalDate } from "../lib/money";
import { Avatar } from "./Avatar";
import { useDialog } from "./useDialog";

interface Row { svc: CatalogService; price: string; date: string; currency: Currency; cycle: BillingCycle; error?: string; done?: boolean }

/**
 * UI refresh, item 11: first-run quick start. Step 1 picks several popular services; step 2 asks for the
 * price and the next renewal date of each (SRS v0.6 US-14: the catalog fills name, category, currency
 * and cycle; the user enters price and date and reviews everything before saving); step 3 creates them
 * with the normal POST /subscriptions, one request per row. Rows that fail (e.g. 409 duplicate name)
 * stay with their message; saved rows are marked.
 */
/** #187: English needs the singular for one row ("Save 1 subscription"); Turkish uses the same form for any number. */
export function saveLabel(t: (key: MessageKey, vars?: Record<string, string | number>) => string, n: number) {
  return n === 1 ? t("quick.saveOne") : t("quick.save", { n });
}

/** The toast after saving: "1 subscription added." / "3 subscriptions added." (#187). */
export function doneMessage(t: (key: MessageKey, vars?: Record<string, string | number>) => string, n: number) {
  return n === 1 ? t("quick.doneOne") : t("quick.done", { n });
}

export function QuickStart({ onClose, onCreate, onDone }: {
  onClose: () => void;
  onCreate: (body: NewSubscription) => Promise<void>;
  onDone: (count: number) => void;
}) {
  const { t, locale } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  const [step, setStep] = useState<1 | 2>(1);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [saving, setSaving] = useState(false);
  const [tried, setTried] = useState(false);
  const shown = searchCatalog(q, locale);

  const toggle = (name: string) => setPicked((p) => (p.includes(name) ? p.filter((n) => n !== name) : [...p, name]));
  const next = () => {
    setRows(CATALOG.filter((s) => picked.includes(s.name)).map((svc) => ({ svc, price: "", date: "", currency: svc.currency, cycle: svc.cycle })));
    setStep(2);
  };
  const edit = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, n) => (n === i ? { ...x, ...patch, error: undefined } : x)));
  const invalid = (r: Row) => parsePrice(r.price) === null || !r.date;

  const save = async () => {
    setTried(true);
    if (rows.some((r) => !r.done && invalid(r))) return;
    setSaving(true);
    let ok = 0;
    const out = [...rows];
    for (let i = 0; i < out.length; i++) {
      const r = out[i]!;
      if (r.done) continue;
      try {
        await onCreate({ name: r.svc.name, price: parsePrice(r.price)!, currency: r.currency, billingCycle: r.cycle, renewalDate: toRenewalDate(r.date), category: r.svc.category });
        out[i] = { ...r, done: true };
        ok++;
      } catch (e) {
        const key = e instanceof ApiProblem ? localDetailKey(e.problem.code) : undefined;
        out[i] = { ...r, error: key ? t(key) : e instanceof ApiProblem ? e.problem.detail ?? e.problem.title : t("api.NETWORK.detail") };
      }
      setRows([...out]);
    }
    setSaving(false);
    if (out.every((r) => r.done)) onDone(ok);
  };

  return (
    <div className="overlay">
      <div className="modal wide-modal" role="dialog" aria-modal="true" aria-labelledby="qs-title" ref={ref}>
        <p className="qs-step" aria-live="polite">{t("quick.step", { n: step, total: 2 })}</p>
        <h2 id="qs-title">{t(step === 1 ? "quick.title1" : "quick.title2")}</h2>
        <p className="help qs-help">{t(step === 1 ? "quick.help1" : "quick.help2")}</p>

        {step === 1 ? (
          <>
            <input className="input" type="search" aria-label={t("quick.search")} placeholder={t("quick.search")} value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
            <div className="qs-grid" role="group" aria-label={t("quick.services")}>
              {shown.map((s) => (
                <button type="button" key={s.name} className="svc" aria-pressed={picked.includes(s.name)} onClick={() => toggle(s.name)}>
                  <Avatar name={s.name} category={s.category} size={34} />
                  <span className="svc-name">{s.name}</span>
                </button>
              ))}
            </div>
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={onClose}>{t("action.cancel")}</button>
              <button type="button" className="btn primary" disabled={picked.length === 0} onClick={next}>{t("quick.next", { n: picked.length })}</button>
            </div>
          </>
        ) : (
          <>
            <ul className="plain qs-rows">
              {rows.map((r, i) => {
                const bad = tried && !r.done && invalid(r);
                return (
                  <li key={r.svc.name} className={`qs-row${r.done ? " done" : ""}`}>
                    <div className="qs-name"><Avatar name={r.svc.name} category={r.svc.category} size={30} /><strong>{r.svc.name}</strong>{r.done && <span className="ok-text">✓ {t("quick.saved")}</span>}</div>
                    <label className="qs-field"><span>{t("form.price")}</span>
                      <input className={`input${bad && parsePrice(r.price) === null ? " invalid" : ""}`} inputMode="decimal" placeholder="0.00" value={r.price} disabled={r.done} onChange={(e) => edit(i, { price: e.target.value })} aria-invalid={bad && parsePrice(r.price) === null} />
                    </label>
                    <label className="qs-field"><span>{t("form.currency")}</span>
                      <select className="select" value={r.currency} disabled={r.done} onChange={(e) => edit(i, { currency: e.target.value as Currency })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
                    </label>
                    <label className="qs-field"><span>{t("form.billingCycle")}</span>
                      <select className="select" value={r.cycle} disabled={r.done} onChange={(e) => edit(i, { cycle: e.target.value as BillingCycle })}>
                        <option value="MONTHLY">{t("cycle.MONTHLY")}</option><option value="YEARLY">{t("cycle.YEARLY")}</option>
                      </select>
                    </label>
                    <label className="qs-field"><span>{t("form.renewalDate")}</span>
                      <input type="date" className={`input${bad && !r.date ? " invalid" : ""}`} value={r.date} disabled={r.done} onChange={(e) => edit(i, { date: e.target.value })} aria-invalid={bad && !r.date} />
                    </label>
                    {r.error && <p className="err-text qs-err" role="alert">{r.error}</p>}
                  </li>
                );
              })}
            </ul>
            {tried && rows.some((r) => !r.done && invalid(r)) && <p className="err-text" role="alert">{t("quick.fill")}</p>}
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setStep(1)} disabled={saving}>{t("quick.back")}</button>
              <button type="button" className="btn primary" onClick={() => void save()} disabled={saving}>{saveLabel(t, rows.filter((r) => !r.done).length)}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
