import { useRef, useState, type FormEvent } from "react";
import { ApiProblem, NetworkError } from "../api/client";
import { localDetailKey } from "../api/problemText";
import { BILLING_CYCLES, CATEGORIES, CURRENCIES, STATUSES, type BillingCycle, type Category, type Currency, type NewSubscription, type Subscription, type SubscriptionStatus, type UpdateSubscription } from "../api/types";
import { useI18n, type MessageKey } from "../i18n";
import { parsePrice, toRenewalDate } from "../lib/money";
import type { CatalogService } from "../lib/catalog";
import { LangSwitch } from "./LangSwitch";
import { ServicePicker } from "./ServicePicker";
import { useDialog } from "./useDialog";

interface Props {
  initial?: Subscription;
  onCancel: () => void;
  /** Resolve on success; throw ApiProblem / NetworkError on failure so the form can show the localized error. */
  onSubmit: (body: NewSubscription | UpdateSubscription) => Promise<void>;
}

/**
 * An error is stored as a message key whenever the UI has its own text, so it is translated again
 * when the language changes while the form is open (#53). Other API details are shown as sent.
 */
type Message = { key: MessageKey } | { text: string };
type Field = "name" | "price" | "renewalDate" | "trialEndsAt" | "form";
type Errors = Partial<Record<Field, Message>>;

/**
 * US-02 (add) and US-05 (edit), with category (feature 2), free trial (feature 2) and popular services
 * (feature 8, add only). Edit sends only changed fields because PATCH requires at least one.
 */
export function SubscriptionForm({ initial, onCancel, onSubmit }: Props) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onCancel);

  // Field values live in this component's state. Changing the language re-renders the form but never
  // remounts it, so typed values survive the switch (#53, NFR-USA-02).
  const start = {
    name: initial?.name ?? "",
    price: initial ? String(initial.price) : "",
    currency: initial?.currency ?? ("USD" as Currency),
    cycle: initial?.billingCycle ?? ("MONTHLY" as BillingCycle),
    date: initial?.renewalDate.slice(0, 10) ?? "",
    status: initial?.status ?? ("ACTIVE" as SubscriptionStatus),
    category: initial?.category ?? ("OTHER" as Category),
    trial: initial?.trialEndsAt !== undefined,
    trialDate: initial?.trialEndsAt?.slice(0, 10) ?? "",
  };
  const [name, setName] = useState(start.name);
  const [price, setPrice] = useState(start.price);
  const [currency, setCurrency] = useState<Currency>(start.currency);
  const [cycle, setCycle] = useState<BillingCycle>(start.cycle);
  const [date, setDate] = useState(start.date);
  const [status, setStatus] = useState<SubscriptionStatus>(start.status);
  const [category, setCategory] = useState<Category>(start.category);
  const [trial, setTrial] = useState(start.trial);
  const [trialDate, setTrialDate] = useState(start.trialDate);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const dirty =
    name !== start.name || price !== start.price || currency !== start.currency ||
    cycle !== start.cycle || date !== start.date || status !== start.status ||
    category !== start.category || trial !== start.trial || trialDate !== start.trialDate;

  const pick = (svc: CatalogService) => {
    setName(svc.name);
    setCategory(svc.category);
    setCurrency(svc.currency);
    setCycle(svc.cycle);
    document.getElementById("f-price")?.focus();
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const p = parsePrice(price);
    const next: Errors = {};
    if (!name.trim()) next.name = { key: "validation.nameRequired" };
    if (p === null) next.price = { key: "validation.priceInvalid" };
    if (!date) next.renewalDate = { key: "validation.dateRequired" };
    if (trial && !trialDate) next.trialEndsAt = { key: "validation.trialRequired" };
    const trialEndsAt = trial && trialDate ? toRenewalDate(trialDate) : null;

    let body: NewSubscription | UpdateSubscription = { name: name.trim(), price: p ?? 0, currency, billingCycle: cycle, renewalDate: toRenewalDate(date), category };
    if (trialEndsAt) (body as NewSubscription).trialEndsAt = trialEndsAt;
    if (initial) {
      const diff: UpdateSubscription = {};
      if (name.trim() !== initial.name) diff.name = name.trim();
      if (p !== null && p !== initial.price) diff.price = p;
      if (currency !== initial.currency) diff.currency = currency;
      if (cycle !== initial.billingCycle) diff.billingCycle = cycle;
      if (date && toRenewalDate(date) !== initial.renewalDate) diff.renewalDate = toRenewalDate(date);
      if (status !== initial.status) diff.status = status;
      if (category !== initial.category) diff.category = category;
      if (trialEndsAt !== (initial.trialEndsAt ?? null)) diff.trialEndsAt = trialEndsAt;
      if (Object.keys(diff).length === 0 && Object.keys(next).length === 0) next.form = { key: "validation.nothingChanged" };
      body = diff;
    }
    setErrors(next);
    if (Object.keys(next).length) {
      const ids = { name: "f-name", price: "f-price", renewalDate: "f-date", trialEndsAt: "f-trial-date" } as const;
      const firstBad = (["name", "price", "renewalDate", "trialEndsAt"] as const).find((k) => next[k]);
      if (firstBad) document.getElementById(ids[firstBad])?.focus();
      return;
    }

    setBusy(true);
    try {
      await onSubmit(body);
    } catch (err) {
      if (err instanceof ApiProblem) {
        const { status: http, code, detail = "" } = err.problem;
        const key = localDetailKey(code);
        const message: Message = key ? { key } : { text: detail };
        setErrors(http === 409 ? { name: message } : { form: message });
        if (http === 409) document.getElementById("f-name")?.focus();
      } else if (err instanceof NetworkError) setErrors({ form: { key: "api.NETWORK.detail" } });
      else throw err;
      setBusy(false);
    }
  }

  const text = (m: Message) => ("key" in m ? t(m.key) : m.text);
  const bad = (k: Field) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `err-${k}` } : {});
  const msg = (k: Field) => errors[k] && <div className="err-text" id={`err-${k}`}>{text(errors[k])}</div>;

  return (
    // A click on the backdrop only closes a form without unsaved input; Cancel and Escape always close.
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && !dirty && !busy) onCancel(); }}>
      <div ref={ref} className="modal" role="dialog" aria-modal="true" aria-labelledby="mt" aria-busy={busy}>
        {/* #183: role="dialog" is not allowed on <form>; the form sits inside the dialog. */}
        <form onSubmit={submit} noValidate>
        <div className="modal-head">
          <h2 id="mt">{t(initial ? "form.editTitle" : "form.addTitle")}</h2>
          <LangSwitch compact />
        </div>
        {!initial && <ServicePicker onPick={pick} />}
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
            <select id="f-currency" className="select input" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} aria-describedby="currency-hint">
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <p className="help full" id="currency-hint" style={{ marginTop: -6 }}>{t("form.currencyHint")}</p>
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
          <div className={initial ? "" : "full"}>
            <label className="f" htmlFor="f-category">{t("form.category")}</label>
            <select id="f-category" className="select input" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{t(`category.${c}`)}</option>)}
            </select>
          </div>
          {initial && (
            <div>
              <label className="f" htmlFor="f-status">{t("form.status")}</label>
              <select id="f-status" className="select input" value={status} onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}>
                {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
              </select>
            </div>
          )}
          <div className="full trial">
            <label className="check">
              <input type="checkbox" checked={trial} onChange={(e) => setTrial(e.target.checked)} />
              <span>{t("form.trial")}</span>
            </label>
            {trial && (
              <div id="trial-fields" className="trial-fields">
                <label className="f" htmlFor="f-trial-date">{t("form.trialEndsAt")}</label>
                <input id="f-trial-date" type="date" className={`input ${errors.trialEndsAt ? "invalid" : ""}`} value={trialDate} onChange={(e) => setTrialDate(e.target.value)} {...bad("trialEndsAt")} aria-describedby={errors.trialEndsAt ? "err-trialEndsAt" : "trial-hint"} />
                {msg("trialEndsAt")}
                <p className="help" id="trial-hint">{t("form.trialHint")}</p>
              </div>
            )}
          </div>
          {errors.form && <div className="err-text full" id="err-form" role="alert">{text(errors.form)}</div>}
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
