import { useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import type { Currency, Forecast, ReminderDay, Subscription, SubscriptionStatus } from "../api/types";
import { useI18n } from "../i18n";
import { dayLabel, daysBetween, todayKey } from "../lib/dates";
import { finalPayment } from "../lib/finalPayment";
import { formatDate, formatMoney } from "../lib/money";
import { useSheetDrag } from "../lib/useSheetDrag";
import { Avatar } from "./Avatar";
import { useDialog } from "./useDialog";

interface Props {
  sub: Subscription;
  forecast: Forecast;
  base: Currency;
  reminderDays: ReminderDay[] | null;
  busy: boolean;
  onClose: () => void;
  onEdit: () => void;
  onStatus: (status: SubscriptionStatus) => void;
  onSimulate: () => void;
  onDelete: () => void;
}

/**
 * UI refresh, item 6: details of one subscription in a side panel. The yearly cost in the base currency
 * comes from POST /dashboard/simulation with this subscription switched off (the API's own saving), the
 * next payments from the 12-month forecast, and the reminder days from the user's settings. Nothing is
 * stored and no amount is calculated here. The panel is a modal dialog (focus trap, Escape, focus return).
 */
export function SubscriptionDetail({ sub, forecast, base, reminderDays, busy, onClose, onEdit, onStatus, onSimulate, onDelete }: Props) {
  const { t, locale } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  // Phones: the panel is a bottom sheet that can be pulled down to close (Close and Escape still work).
  const drag = useSheetDrag(ref, onClose);
  const [yearly, setYearly] = useState<number | null>(null);
  const active = sub.status === "ACTIVE";
  useEffect(() => {
    if (!active) return;
    let live = true;
    api.simulateDashboard(locale, base, [sub.id]).then((r) => { if (live) setYearly(r.yearlySaving); }, () => { if (live) setYearly(null); });
    return () => { live = false; };
  }, [sub.id, active, base, locale]);
  const today = todayKey();
  const next = forecast.months.flatMap((m) => m.payments).filter((p) => p.subscriptionId === sub.id && p.date.slice(0, 10) >= today).slice(0, 4);
  const trialLeft = sub.trialEndsAt ? daysBetween(today, sub.trialEndsAt.slice(0, 10)) : -1;
  const money = (n: number, c: Currency = forecast.baseCurrency) => formatMoney(n, locale, c);
  // Item 25: days to the next planned payment (forecast), as a ring that fills up over the billing period.
  const nextDate = next[0]?.date.slice(0, 10);
  const daysLeft = nextDate ? daysBetween(today, nextDate) : null;
  const period = sub.billingCycle === "YEARLY" ? 365 : 30;
  const fill = daysLeft === null ? 0 : Math.max(0, Math.min(1, 1 - daysLeft / period));
  const RING = 2 * Math.PI * 26;
  const fp = finalPayment(sub, today);

  return (
    <div className="overlay sheet-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="detail-title" ref={ref} data-testid="detail">
        <div className="sheet-grab" aria-hidden="true" {...drag}><span /></div>
        <div className="sheet-head" {...drag}>
          <Avatar name={sub.name} category={sub.category} size={48} />
          <div className="sheet-title">
            <h2 id="detail-title">{sub.name}</h2>
            <p className="sub-meta">{t(`cycle.${sub.billingCycle}`)} · <span className={`cat-text cat-${sub.category}`}>{t(`category.${sub.category}`)}</span></p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t("action.close")} autoFocus>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>

        {fp && (
          <div className="final-pay" data-testid="detail-final">
            <p className="cd-label">{t("final.title")}</p>
            <p className="cd-when">
              {fp.trial ? t("final.trial", { date: formatDate(fp.endsOn, locale) })
                : fp.daysLeft < 0 ? t("final.ended", { date: formatDate(fp.endsOn, locale) })
                : fp.daysLeft === 0 ? t("final.endsToday")
                : fp.daysLeft === 1 ? t("final.endsTomorrow", { date: formatDate(fp.endsOn, locale) })
                : t("final.ends", { date: formatDate(fp.endsOn, locale), n: fp.daysLeft })}
            </p>
            <p className="final-note">{t("final.note")}</p>
          </div>
        )}

        {daysLeft !== null && (
          <div className="countdown" data-testid="detail-countdown">
            <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
              <circle cx="32" cy="32" r="26" className="cd-track" />
              <circle cx="32" cy="32" r="26" className="cd-fill" strokeDasharray={`${fill * RING} ${RING}`} transform="rotate(-90 32 32)" />
              <text x="32" y="37" textAnchor="middle" className="cd-num">{daysLeft}</text>
            </svg>
            <div>
              <p className="cd-label">{t("detail.countdownLabel")}</p>
              <p className="cd-when">
                {daysLeft === 0 ? t("detail.countdownToday") : daysLeft === 1 ? t("detail.countdownTomorrow") : t("detail.countdownDays", { n: daysLeft })}
                {" · "}{money(next[0]!.amount)}
              </p>
            </div>
          </div>
        )}

        <dl className="facts">
          <div><dt>{t("detail.price")}</dt><dd className="num">{money(sub.price, sub.currency)} <small>{t(sub.billingCycle === "YEARLY" ? "cycle.perYear" : "cycle.perMonth")}</small></dd></div>
          <div><dt>{t("detail.status")}</dt><dd><span className={`badge ${sub.status}`}>{t(`status.${sub.status}`)}</span></dd></div>
          {fp
            ? <div><dt>{t(fp.daysLeft < 0 ? "list.accessEnded" : "list.accessEnds")}</dt><dd>{formatDate(fp.endsOn, locale)}</dd></div>
            : trialLeft >= 0 && nextDate
              ? <div><dt>{t("list.firstCharge")}</dt><dd>{formatDate(nextDate, locale)}</dd></div>
              : <div><dt>{t("list.renews")}</dt><dd>{formatDate(sub.renewalDate, locale)}</dd></div>}
          {trialLeft >= 0 && <div><dt>{t("detail.trial")}</dt><dd>{dayLabel(sub.trialEndsAt!.slice(0, 10), locale)}</dd></div>}
          <div className="wide">
            <dt>{t("detail.yearly", { currency: base })}</dt>
            <dd className="num big" data-testid="detail-yearly">{active ? (yearly === null ? "…" : money(yearly, base)) : t("detail.notCounted")}</dd>
          </div>
        </dl>

        <section aria-labelledby="detail-next">
          <h3 className="sheet-sub" id="detail-next">{t("detail.next")}</h3>
          {!active || next.length === 0 ? <p className="help">{t("detail.noNext")}</p> : (
            <ul className="plain timeline">
              {next.map((p) => (
                <li key={p.date}><span className="tl-dot" aria-hidden="true" /><span className="tl-date">{dayLabel(p.date.slice(0, 10), locale)}</span><span className="tl-amt num">{money(p.amount)}</span></li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="detail-rem">
          <h3 className="sheet-sub" id="detail-rem">{t("detail.reminders")}</h3>
          <p className="help">{reminderDays && reminderDays.length > 0 ? t("detail.reminderDays", { days: reminderDays.join(", ") }) : t("detail.reminderNone")}</p>
        </section>

        <div className="sheet-actions">
          <button type="button" className="btn primary" onClick={onEdit}>{t("action.edit")}</button>
          {active
            ? <button type="button" className="btn ghost" disabled={busy} onClick={() => onStatus("PAUSED")}>{t("action.pause")}</button>
            : <button type="button" className="btn ghost" disabled={busy} onClick={() => onStatus("ACTIVE")}>{t("action.resume")}</button>}
          {/* Same actions and order as the row (QA: the detail panel had no direct cancel). */}
          {sub.status !== "CANCELLED" && <button type="button" className="btn ghost" disabled={busy} onClick={() => onStatus("CANCELLED")}>{t("action.markCancelled")}</button>}
          {active && <button type="button" className="btn ghost" onClick={onSimulate}>{t("detail.simulate")}</button>}
          <button type="button" className="btn danger" disabled={busy} onClick={onDelete}>{t("action.delete")}</button>
        </div>
      </div>
    </div>
  );
}
