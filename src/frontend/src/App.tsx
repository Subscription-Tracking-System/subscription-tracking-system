import { useEffect, useState } from "react";
import { api } from "./api/client";
import { localDetailKey, localTitleKey } from "./api/problemText";
import { CURRENCIES, type Currency, type NewSubscription, type Subscription, type SubscriptionStatus, type UpdateSubscription } from "./api/types";
import { Dashboard } from "./components/Dashboard";
import { DeleteDialog } from "./components/DeleteDialog";
import { Header, type View } from "./components/Header";
import { EmptyState, SubscriptionList } from "./components/SubscriptionList";
import { SubscriptionForm } from "./components/SubscriptionForm";
import { FOCUS_FALLBACK_ID } from "./components/useDialog";
import { toLoadError, useSubscriptionData } from "./hooks";
import { useI18n } from "./i18n";

const BASE_KEY = "sts.base";
const readBase = (): Currency => {
  try { const v = localStorage.getItem(BASE_KEY); if (CURRENCIES.includes(v as Currency)) return v as Currency; } catch { /* ignore */ }
  return "TRY"; // US-06 / FR-09 default
};

type Modal = { type: "add" } | { type: "edit"; sub: Subscription } | { type: "delete"; sub: Subscription } | null;

export function App() {
  const { t, locale } = useI18n();
  const [view, setView] = useState<View>("dashboard");
  const [base, setBase] = useState<Currency>(readBase);
  const [modal, setModal] = useState<Modal>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const { subs, summary, error, setError, refresh } = useSubscriptionData(base);

  useEffect(() => { document.title = t("app.name"); }, [t]);
  useEffect(() => { if (toast) { const id = setTimeout(() => setToast(null), 2600); return () => clearTimeout(id); } }, [toast]);

  const chooseBase = (c: Currency) => { setBase(c); try { localStorage.setItem(BASE_KEY, c); } catch { /* ignore */ } };

  // After a write the list is refreshed BEFORE the dialog closes, so focus can return to a control
  // that still exists (or to the page heading if the row is gone, #55).

  const save = async (body: NewSubscription | UpdateSubscription) => {
    const editing = modal?.type === "edit";
    if (modal?.type === "edit") await api.updateSubscription(locale, modal.sub.id, body as UpdateSubscription);
    else await api.createSubscription(locale, body as NewSubscription);
    await refresh();
    setModal(null);
    setToast(t(editing ? "toast.updated" : "toast.created"));
  };

  const changeStatus = async (s: Subscription, status: SubscriptionStatus) => {
    if (busyId) return;
    setBusyId(s.id);
    try {
      await api.updateSubscription(locale, s.id, { status });
      await refresh();
      setModal(null);
      setToast(t("toast.statusChanged", { status: t(`status.${status}`) }));
    } catch (e) {
      await refresh();
      setModal(null);
      setError(toLoadError(e)); // after refresh(), which would otherwise clear the banner
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (s: Subscription) => {
    if (busyId) return;
    setBusyId(s.id);
    try {
      await api.deleteSubscription(locale, s.id);
      await refresh();
      setModal(null);
      setToast(t("toast.deleted"));
    } catch (e) {
      await refresh(); // 404 = already gone: the refreshed list shows the real state
      setModal(null);
      setError(toLoadError(e));
    } finally {
      setBusyId(null);
    }
  };

  const add = () => setModal({ type: "add" });
  // Texts the UI knows are rendered from the code, so the banner follows a language switch.
  const titleKey = error?.kind === "api" ? localTitleKey(error.code) : undefined;
  const detailKey = error?.kind === "api" ? localDetailKey(error.code) : undefined;
  const bannerTitle = !error ? "" : error.kind === "network" ? t("banner.networkTitle") : titleKey ? t(titleKey) : error.title;
  const bannerDetail = !error ? "" : error.kind === "network" ? t("api.NETWORK.detail") : detailKey ? t(detailKey) : error.detail;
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
                <strong>{bannerTitle}</strong>
                {bannerDetail}
              </div>
              <button type="button" className="btn ghost small" onClick={() => void refresh()}>{t("action.retry")}</button>
              <button type="button" className="btn ghost small" onClick={() => setError(null)}>{t("action.dismiss")}</button>
            </div>
          )}
          <div className="page-head">
            <div>
              <h1 id={FOCUS_FALLBACK_ID} tabIndex={-1}>{view === "dashboard" ? t("dashboard.title") : t("list.title")}</h1>
              <p>{view === "dashboard" ? t("dashboard.subtitle") : t("list.subtitle")}</p>
            </div>
            <button type="button" className="btn primary" onClick={add}>+ {t("action.add")}</button>
          </div>
          {!loaded && !error && <p className="help" role="status" aria-busy="true">{t("loading.text")}</p>}
          {loaded && empty && <EmptyState onAdd={add} />}
          {loaded && !empty && view === "dashboard" && <Dashboard summary={summary} subs={subs} onViewAll={() => setView("subscriptions")} />}
          {loaded && !empty && view === "subscriptions" && (
            <SubscriptionList subs={subs} busyId={busyId} onAdd={add} onEdit={(sub) => setModal({ type: "edit", sub })} onStatus={(sub, st) => void changeStatus(sub, st)} onDelete={(sub) => setModal({ type: "delete", sub })} />
          )}
        </div>
      </main>
      {(modal?.type === "add" || modal?.type === "edit") && (
        <SubscriptionForm key={modal.type === "edit" ? modal.sub.id : "new"} initial={modal.type === "edit" ? modal.sub : undefined} onCancel={() => setModal(null)} onSubmit={save} />
      )}
      {modal?.type === "delete" && (
        <DeleteDialog sub={modal.sub} busy={busyId === modal.sub.id} onKeep={() => setModal(null)} onMarkCancelled={() => void changeStatus(modal.sub, "CANCELLED")} onDelete={() => void remove(modal.sub)} />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
