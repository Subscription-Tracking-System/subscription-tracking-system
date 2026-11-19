import { useState } from "react";
import { STATUSES, type Subscription, type SubscriptionStatus } from "../api/types";
import { useI18n } from "../i18n";
import { formatDate, formatMoney } from "../lib/money";

interface Props {
  subs: Subscription[];
  onAdd: () => void;
  onEdit: (s: Subscription) => void;
  onStatus: (s: Subscription, status: SubscriptionStatus) => void;
  onDelete: (s: Subscription) => void;
}

export function SubscriptionList({ subs, onAdd, onEdit, onStatus, onDelete }: Props) {
  const { t, locale } = useI18n();
  const [filter, setFilter] = useState<"ALL" | SubscriptionStatus>("ALL");
  const shown = subs.filter((s) => filter === "ALL" || s.status === filter);
  const btn = (s: Subscription, status: SubscriptionStatus, label: string) => (
    <button type="button" className="btn ghost small" onClick={() => onStatus(s, status)}>{label}</button>
  );

  if (subs.length === 0) return <EmptyState onAdd={onAdd} />;
  return (
    <>
      <div className="filters" role="group" aria-label={t("list.filterLabel")}>
        {(["ALL", ...STATUSES] as const).map((f) => (
          <button type="button" key={f} className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f === "ALL" ? t("filter.all") : t(`status.${f}`)}
          </button>
        ))}
      </div>
      {shown.length === 0 ? <div className="card empty"><p>{t("empty.filtered")}</p></div> : (
        <div className="list">
          {shown.map((s) => (
            <article className="sub" key={s.id} data-testid={`sub-${s.id}`}>
              <div><h3 className="sub-name">{s.name}</h3><p className="sub-meta">{t(`cycle.${s.billingCycle}`)}</p></div>
              <div className="sub-price"><strong>{formatMoney(s.price, locale, s.currency)}</strong><span>{t(s.billingCycle === "YEARLY" ? "cycle.perYear" : "cycle.perMonth")}</span></div>
              <div className="sub-renew"><span className="lbl">{t("list.renews")}</span>{formatDate(s.renewalDate, locale)}</div>
              <span className={`badge sub-status ${s.status}`}>{t(`status.${s.status}`)}</span>
              <div className="sub-actions">
                <button type="button" className="btn ghost small" onClick={() => onEdit(s)}>{t("action.edit")}</button>
                {s.status === "ACTIVE" && btn(s, "PAUSED", t("action.pause"))}
                {s.status !== "ACTIVE" && btn(s, "ACTIVE", t("action.resume"))}
                {s.status !== "CANCELLED" && btn(s, "CANCELLED", t("action.markCancelled"))}
                <button type="button" className="btn danger small" onClick={() => onDelete(s)}>{t("action.delete")}</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

export function EmptyState({ onAdd }: { onAdd: () => void }) {
  const { t } = useI18n();
  return (
    <div className="card empty">
      <h2>{t("empty.title")}</h2>
      <p>{t("empty.body")}</p>
      <button type="button" className="btn primary" onClick={onAdd}>{t("action.add")}</button>
    </div>
  );
}
