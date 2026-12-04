import { useEffect, useState } from "react";
import { api } from "./api/client";
import { localDetailKey, localTitleKey } from "./api/problemText";
import { CURRENCIES, type Budget, type Currency, type NewSubscription, type Subscription, type SubscriptionStatus, type UpdateSubscription } from "./api/types";
import { BudgetDialog } from "./components/BudgetDialog";
import { CalendarView } from "./components/CalendarView";
import { Dashboard } from "./components/Dashboard";
import { DeleteDialog } from "./components/DeleteDialog";
import { AuthScreen } from "./components/AuthScreen";
import { Header, type View } from "./components/Header";
import { NotificationsDialog } from "./components/NotificationsDialog";
import { SimulatorView } from "./components/SimulatorView";
import { EmptyState, SubscriptionList } from "./components/SubscriptionList";
import { SubscriptionForm } from "./components/SubscriptionForm";
import { FOCUS_FALLBACK_ID } from "./components/useDialog";
import { toLoadError, useSubscriptionData } from "./hooks";
import { useI18n, type MessageKey } from "./i18n";
import { dayLabel } from "./lib/dates";
import { dueItems, notify } from "./lib/browserNotify";
import { formatMoney } from "./lib/money";
import { signOut, useSession, type Session } from "./lib/session";
import type { NotificationSettings, ReminderDay } from "./api/types";

const BASE_KEY = "sts.base";
const readBase = (): Currency => {
  try { const v = localStorage.getItem(BASE_KEY); if (CURRENCIES.includes(v as Currency)) return v as Currency; } catch { /* ignore */ }
  return "TRY"; // US-06 / FR-09 default
};

type Modal = { type: "add" } | { type: "edit"; sub: Subscription } | { type: "delete"; sub: Subscription } | { type: "budget" } | { type: "notifications" } | null;

const TITLES: Record<View, [MessageKey, MessageKey]> = {
  dashboard: ["dashboard.title", "dashboard.subtitle"],
  subscriptions: ["list.title", "list.subtitle"],
  calendar: ["calendar.title", "calendar.subtitle"],
  simulator: ["simulator.title", "simulator.subtitle"],
};

/** Without a session the sign-in screen; a new session starts a fresh workspace (no data of the previous user). */
export function App() {
  const session = useSession();
  return session ? <Workspace key={session.token} session={session} /> : <AuthScreen />;
}

function Workspace({ session }: { session: Session }) {
  const { t, locale } = useI18n();
  const [view, setView] = useState<View>("dashboard");
  const [base, setBase] = useState<Currency>(readBase);
  const [modal, setModal] = useState<Modal>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const { data, subs, error, setError, refresh } = useSubscriptionData(base);
  const [reminderDays, setReminderDays] = useState<ReminderDay[] | null>(null);

  // #69: the reminder days chosen in the settings also drive the browser notifications on this device.
  useEffect(() => {
    api.getNotificationSettings(locale).then((s) => setReminderDays(s.daysBefore), () => setReminderDays(null));
    // the days do not depend on the language; load them once
  }, []);
  useEffect(() => {
    if (!data || !reminderDays) return;
    const items = dueItems(data.forecast, data.subs, reminderDays);
    notify(items, t("push.title"), (i) => (i.trial
      ? t("push.trial", { name: i.name, date: dayLabel(i.date, locale) })
      : t("push.payment", { name: i.name, amount: formatMoney(i.amount, locale, data.forecast.baseCurrency), date: dayLabel(i.date, locale) })));
  }, [data, reminderDays, t, locale]);

  useEffect(() => { document.title = t("app.name"); }, [t]);
  useEffect(() => { if (toast) { const id = setTimeout(() => setToast(null), 2600); return () => clearTimeout(id); } }, [toast]);

  const chooseBase = (c: Currency) => { setBase(c); try { localStorage.setItem(BASE_KEY, c); } catch { /* ignore */ } };

  // After a write the data is refreshed BEFORE the dialog closes, so focus can return to a control
  // that still exists (or to the page heading if the row is gone, #55).

  const save = async (body: NewSubscription | UpdateSubscription) => {
    const editing = modal?.type === "edit";
    if (modal?.type === "edit") await api.updateSubscription(locale, modal.sub.id, body as UpdateSubscription);
    else await api.createSubscription(locale, body as NewSubscription);
    await refresh();
    setModal(null);
    setToast(t(editing ? "toast.updated" : "toast.created"));
  };

  const savedNotifications = (s: NotificationSettings) => {
    setReminderDays(s.daysBefore);
    setModal(null);
    setToast(t("toast.notifySaved"));
  };

  const saveBudget = async (b: Budget) => {
    await api.setBudget(locale, b);
    await refresh();
    setModal(null);
    setToast(t("toast.budgetSaved"));
  };

  const removeBudget = async () => {
    try {
      await api.deleteBudget(locale);
      await refresh();
      setToast(t("toast.budgetRemoved"));
    } catch (e) {
      await refresh();
      setError(toLoadError(e));
    }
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
  const loaded = data !== null;
  const empty = loaded && data.subs.length === 0;
  // Texts the UI knows are rendered from the code, so the banner follows a language switch.
  const titleKey = error?.kind === "api" ? localTitleKey(error.code) : undefined;
  const detailKey = error?.kind === "api" ? localDetailKey(error.code) : undefined;
  const bannerTitle = !error ? "" : error.kind === "network" ? t("banner.networkTitle") : titleKey ? t(titleKey) : error.title;
  const bannerDetail = !error ? "" : error.kind === "network" ? t("api.NETWORK.detail") : detailKey ? t(detailKey) : error.detail;
  const [title, subtitle] = TITLES[view];

  return (
    <>
      <Header view={view} onView={setView} base={base} onBase={chooseBase} onNotifications={() => setModal({ type: "notifications" })} email={session.email} onSignOut={() => signOut()} />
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
              <h1 id={FOCUS_FALLBACK_ID} tabIndex={-1}>{t(title)}</h1>
              <p>{t(subtitle)}</p>
            </div>
            <button type="button" className="btn primary" onClick={add}>+ {t("action.add")}</button>
          </div>
          {!loaded && !error && <p className="help" role="status" aria-busy="true">{t("loading.text")}</p>}
          {loaded && empty && <EmptyState onAdd={add} />}
          {loaded && !empty && view === "dashboard" && (
            <Dashboard data={data} onBudget={() => setModal({ type: "budget" })} onRemoveBudget={() => void removeBudget()} />
          )}
          {loaded && !empty && view === "subscriptions" && (
            <SubscriptionList subs={data.subs} busyId={busyId} onAdd={add} onEdit={(sub) => setModal({ type: "edit", sub })} onStatus={(sub, st) => void changeStatus(sub, st)} onDelete={(sub) => setModal({ type: "delete", sub })} />
          )}
          {loaded && !empty && view === "calendar" && <CalendarView forecast={data.forecast} />}
          {loaded && !empty && view === "simulator" && <SimulatorView subs={data.subs} base={base} onError={setError} />}
        </div>
      </main>
      {(modal?.type === "add" || modal?.type === "edit") && (
        <SubscriptionForm key={modal.type === "edit" ? modal.sub.id : "new"} initial={modal.type === "edit" ? modal.sub : undefined} onCancel={() => setModal(null)} onSubmit={save} />
      )}
      {modal?.type === "delete" && (
        <DeleteDialog sub={modal.sub} busy={busyId === modal.sub.id} onKeep={() => setModal(null)} onMarkCancelled={() => void changeStatus(modal.sub, "CANCELLED")} onDelete={() => void remove(modal.sub)} />
      )}
      {modal?.type === "budget" && data && (
        <BudgetDialog initial={data.budget} defaultCurrency={base} onCancel={() => setModal(null)} onSubmit={saveBudget} />
      )}
      {modal?.type === "notifications" && <NotificationsDialog accountEmail={session.email} onClose={() => setModal(null)} onSaved={savedNotifications} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
