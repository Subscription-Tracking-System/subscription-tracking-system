import { useRef, useState, type FormEvent } from "react";
import { ApiProblem, NetworkError } from "../api/client";
import { CURRENCIES, type Budget, type Currency } from "../api/types";
import { useI18n, type MessageKey } from "../i18n";
import { parsePrice } from "../lib/money";
import { useDialog } from "./useDialog";

interface Props { initial: Budget | null; defaultCurrency: Currency; onCancel: () => void; onSubmit: (b: Budget) => Promise<void> }

/** Feature 7: set or change the monthly budget (PUT /budget). */
export function BudgetDialog({ initial, defaultCurrency, onCancel, onSubmit }: Props) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onCancel);
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? defaultCurrency);
  const [error, setError] = useState<{ key: MessageKey } | { text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const n = parsePrice(amount);
    if (n === null || n <= 0) { setError({ key: "budget.amountInvalid" }); document.getElementById("b-amount")?.focus(); return; }
    setBusy(true);
    try {
      await onSubmit({ amount: n, currency });
    } catch (err) {
      if (err instanceof ApiProblem) setError({ text: err.problem.detail ?? err.problem.title });
      else if (err instanceof NetworkError) setError({ key: "api.NETWORK.detail" });
      else throw err;
      setBusy(false);
    }
  }
  const msg = error && ("key" in error ? t(error.key) : error.text);
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onCancel(); }}>
      <div ref={ref} className="modal narrow" role="dialog" aria-modal="true" aria-labelledby="bt">
        {/* #183: role="dialog" is not allowed on <form>; the form sits inside the dialog. */}
        <form onSubmit={submit} noValidate>
        <h2 id="bt">{t("budget.dialogTitle")}</h2>
        <div className="form-grid">
          <div>
            <label className="f" htmlFor="b-amount">{t("budget.amount")}</label>
            <input id="b-amount" className={`input ${error ? "invalid" : ""}`} inputMode="decimal" value={amount} autoFocus
              onChange={(e) => setAmount(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby={error ? "b-err" : "b-hint"} />
          </div>
          <div>
            <label className="f" htmlFor="b-currency">{t("form.currency")}</label>
            <select id="b-currency" className="select input" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <p className="help full" id="b-hint">{t("budget.hint")}</p>
          {msg && <div className="err-text full" id="b-err" role="alert">{msg}</div>}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onCancel}>{t("action.cancel")}</button>
          <button type="submit" className="btn primary" disabled={busy}>{t("action.save")}</button>
        </div>
        </form>
      </div>
    </div>
  );
}
