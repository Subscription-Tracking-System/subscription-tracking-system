import { useEffect, useState } from "react";
import { api } from "./api/client";
import { CURRENCIES, type Currency, type NewSubscription, type Subscription, type SubscriptionStatus, type UpdateSubscription } from "./api/types";
import { Dashboard } from "./components/Dashboard";
import { DeleteDialog } from "./components/DeleteDialog";
import { Header, type View } from "./components/Header";
import { EmptyState, SubscriptionList } from "./components/SubscriptionList";
import { SubscriptionForm } from "./components/SubscriptionForm";
import { toLoadError, useSubscriptionData } from "./hooks";
import { useI18n } from "./i18n";

const BASE_KEY = "sts.base";
const readBase = (): Currency => {
  try { const v = localStorage.getItem(BASE_KEY); if (CURRENCIES.includes(v as Currency)) return v as Currency; } catch { /* ignore */ }
  return "TRY"; // US-06 default
};

type Modal = { type: "add" } | { type: "edit"; sub: Subscription } | { type: "delete"; sub: Subscription } | null;

export function App() {
  const { t, locale } = useI18n();
  const [view, setView] = useState<View>("dashboard");
  const [base, setBase] = useState<Currency>(readBase);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);
  const { subs, summary, error, setError, refresh } = useSubscriptionData(base);

  useEffect(() => { if (toast) { const id = setTimeout(() => setToast(null), 2600); return () => clearTimeout(id); } }, [toast]);

  const chooseBase = (c: Currency) => { setBase(c); try { localStorage.setItem(BASE_KEY, c); } catch { /* ignore */ } };

  /** Every successful write refetches list + summary so the dashboard total never goes stale. */
  const save = async (body: NewSubscription | UpdateSubscription) => {
    if (modal?.type === "edit") await api.updateSubscription(locale, modal.sub.id, body as UpdateSubscription);
    else await api.createSubscription(locale, body as NewSubscription);
    const msg = modal?.type === "edit" ? t("toast.updated") : t("toast.created");
    setModal(null); await refresh(); setToast(msg);
  };
  const changeStatus = async (s: Subscription, status: SubscriptionStatus) => {
    try { await api.updateSubscription(locale, s.id, { status }); setModal(null); await refresh(); setToast(t("toast.statusChanged", { status: t(`status.${status}`) })); }
    catch (e) { setModal(null); setError(toLoadError(e)); await refresh(); }
  };
  const remove = async (s: Subscription) => {
    try { await api.deleteSubscription(locale, s.id); setModal(null); await refresh(); setToast(t("toast.deleted")); }
    catch (e) { setModal(null); setError(toLoadError(e)); await refresh(); } // 404 = already gone: list is refetched
  };

  const add = () => setModal({ type: "add" });
  const loaded = subs !== null && summary !== null;
  const empty = loaded && subs.length === 0;

  return (
    <>
      <Header view={view} onView={setView} base={base} onBase={chooseBase} />
      <main>
        <div className="wrap">
          {error && (
            <div className="banner err" role="alert">
              <div className="grow">
                <strong>{error.kind === "network" ? t("banner.networkTitle") : error.code === "UNAUTHORIZED" ? t("banner.unauthorizedTitle") : error.title}</strong>
                {error.kind === "network" ? t("api.NETWORK.detail") : error.detail}
              </div>
              <button type="button" className="btn ghost small" onClick={() => void refresh()}>{t("action.retry")}</button>
              <button type="button" className="btn ghost small" onClick={() => setError(null)}>{t("action.dismiss")}</button>
            </div>
          )}
          <div className="page-head">
            <div>
              <h1>{view === "dashboard" ? t("dashboard.title") : t("list.title")}</h1>
              <p>{view === "dashboard" ? t("dashboard.subtitle") : t("list.subtitle")}</p>
            </div>
            <button type="button" className="btn primary" onClick={add}>+ {t("action.add")}</button>
          </div>
          {!loaded && !error && <p className="help" role="status" aria-busy="true">{t("loading.text")}</p>}
          {loaded && empty && <EmptyState onAdd={add} />}
          {loaded && !empty && view === "dashboard" && <Dashboard summary={summary} subs={subs} onViewAll={() => setView("subscriptions")} />}
          {loaded && !empty && view === "subscriptions" && (
            <SubscriptionList subs={subs} onAdd={add} onEdit={(sub) => setModal({ type: "edit", sub })} onStatus={changeStatus} onDelete={(sub) => setModal({ type: "delete", sub })} />
          )}
        </div>
      </main>
      {(modal?.type === "add" || modal?.type === "edit") && (
        <SubscriptionForm key={modal.type === "edit" ? modal.sub.id : "new"} initial={modal.type === "edit" ? modal.sub : undefined} onCancel={() => setModal(null)} onSubmit={save} />
      )}
      {modal?.type === "delete" && (
        <DeleteDialog sub={modal.sub} onKeep={() => setModal(null)} onMarkCancelled={() => void changeStatus(modal.sub, "CANCELLED")} onDelete={() => void remove(modal.sub)} />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
