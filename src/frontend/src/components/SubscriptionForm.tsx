import { useState, type FormEvent } from "react";
import { ApiProblem, NetworkError } from "../api/client";
import { BILLING_CYCLES, CURRENCIES, STATUSES, type BillingCycle, type Currency, type NewSubscription, type Subscription, type SubscriptionStatus, type UpdateSubscription } from "../api/types";
import { useI18n } from "../i18n";
import { toRenewalDate } from "../lib/money";
import { useEscape } from "./useEscape";

interface Props {
  initial?: Subscription;
  onCancel: () => void;
  /** Resolve on success; throw ApiProblem / NetworkError on failure so the form can show the localized error. */
  onSubmit: (body: NewSubscription | UpdateSubscription) => Promise<void>;
}
type Errors = { name?: string; price?: string; renewalDate?: string; form?: string };

/** US-02 (add) and US-05 (edit). Edit sends only changed fields because PATCH requires at least one. */
export function SubscriptionForm({ initial, onCancel, onSubmit }: Props) {
  const { t } = useI18n();
  useEscape(onCancel);
  const [name, setName] = useState(initial?.name ?? "");
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? "USD");
  const [cycle, setCycle] = useState<BillingCycle>(initial?.billingCycle ?? "MONTHLY");
  const [date, setDate] = useState(initial?.renewalDate.slice(0, 10) ?? "");
  const [status, setStatus] = useState<SubscriptionStatus>(initial?.status ?? "ACTIVE");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const p = Number(price.replace(",", "."));
    const next: Errors = {};
    if (!name.trim()) next.name = t("validation.nameRequired");
    if (price.trim() === "" || !Number.isFinite(p) || p < 0) next.price = t("validation.priceInvalid");
    if (!date) next.renewalDate = t("validation.dateRequired");

    let body: NewSubscription | UpdateSubscription = { name: name.trim(), price: p, currency, billingCycle: cycle, renewalDate: toRenewalDate(date) };
    if (initial) {
      const diff: UpdateSubscription = {};
      if (name.trim() !== initial.name) diff.name = name.trim();
      if (p !== initial.price) diff.price = p;
      if (currency !== initial.currency) diff.currency = currency;
      if (cycle !== initial.billingCycle) diff.billingCycle = cycle;
      if (date && toRenewalDate(date) !== initial.renewalDate) diff.renewalDate = toRenewalDate(date);
      if (status !== initial.status) diff.status = status;
      if (Object.keys(diff).length === 0 && Object.keys(next).length === 0) next.form = t("validation.nothingChanged");
      body = diff;
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      await onSubmit(body);
    } catch (err) {
      if (err instanceof ApiProblem) {
        const { status: http, detail = "" } = err.problem;
        setErrors(http === 409 ? { name: detail } : { form: detail });
      } else if (err instanceof NetworkError) setErrors({ form: t("api.NETWORK.detail") });
      else throw err;
      setBusy(false);
    }
  }

  const bad = (k: keyof Errors) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `err-${k}` } : {});
  const msg = (k: keyof Errors) => errors[k] && <div className="err-text" id={`err-${k}`}>{errors[k]}</div>;

  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="mt" onSubmit={submit} noValidate>
        <h2 id="mt">{t(initial ? "form.editTitle" : "form.addTitle")}</h2>
        <div className="form-grid">
          <div className="full">
            <label className="f" htmlFor="f-name">{t("form.name")}</label>
            <input id="f-name" className={`input ${errors.name ? "invalid" : ""}`} value={name} placeholder={t("form.namePlaceholder")} autoComplete="off" autoFocus onChange={(e) => setName(e.target.value)} {...bad("name")} />
            {msg("name")}
          </div>
          <div>
            <label className="f" htmlFor="f-price">{t("form.price")}</label>
            <input id="f-price" className={`input ${errors.price ? "invalid" : ""}`} inputMode="decimal" value={price} placeholder="0.00" onChange={(e) => setPrice(e.target.value)} {...bad("price")} />
            {msg("price")}
          </div>
          <div>
            <label className="f" htmlFor="f-currency">{t("form.currency")}</label>
            <select id="f-currency" className="select input" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <p className="help full" style={{ marginTop: -6 }}>{t("form.currencyHint")}</p>
          <div>
            <label className="f" htmlFor="f-cycle">{t("form.billingCycle")}</label>
            <select id="f-cycle" className="select input" value={cycle} onChange={(e) => setCycle(e.target.value as BillingCycle)}>
              {BILLING_CYCLES.map((c) => <option key={c} value={c}>{t(`cycle.${c}`)}</option>)}
            </select>
          </div>
          <div>
            <label className="f" htmlFor="f-date">{t("form.renewalDate")}</label>
            <input id="f-date" type="date" className={`input ${errors.renewalDate ? "invalid" : ""}`} value={date} onChange={(e) => setDate(e.target.value)} {...bad("renewalDate")} />
            {msg("renewalDate")}
          </div>
          {initial && (
            <div className="full">
              <label className="f" htmlFor="f-status">{t("form.status")}</label>
              <select id="f-status" className="select input" value={status} onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}>
                {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
              </select>
            </div>
          )}
          {errors.form && <div className="err-text full" role="alert">{errors.form}</div>}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onCancel}>{t("action.cancel")}</button>
          <button type="submit" className="btn primary" disabled={busy}>{t("action.save")}</button>
        </div>
      </form>
    </div>
  );
}
