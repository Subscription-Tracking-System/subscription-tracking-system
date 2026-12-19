import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiProblem } from "./api/client";
import { localDetailKey, localTitleKey } from "./api/problemText";
import { CURRENCIES, type Budget, type Currency, type NewSubscription, type Subscription, type SubscriptionStatus, type UpdateSubscription } from "./api/types";
import { BudgetDialog } from "./components/BudgetDialog";
import { CalendarView } from "./components/CalendarView";
import { CommandPalette, type Command } from "./components/CommandPalette";
import { SubscriptionDetail } from "./components/SubscriptionDetail";
import { QuickStart, doneMessage } from "./components/QuickStart";
import { SummaryCard } from "./components/SummaryCard";
import { Avatar } from "./components/Avatar";
import { Dashboard } from "./components/Dashboard";
import { DeleteDialog } from "./components/DeleteDialog";
import { flushSync } from "react-dom";
import { canAnimate } from "./lib/motion";
import { inTrial } from "./lib/trial";
import { AuthScreen } from "./components/AuthScreen";
import { Skeleton } from "./components/Skeleton";
import { Tour, takeTourPending } from "./components/Tour";
import { SettingsDialog } from "./components/SettingsDialog";
import { ShortcutsDialog, isMac } from "./components/ShortcutsDialog";
import { sampleSubscriptions } from "./lib/samples";
import { Header, type View } from "./components/Header";
import type { Locale } from "./api/types";
import { NotificationsDialog } from "./components/NotificationsDialog";
import { SimulatorView } from "./components/SimulatorView";
import { EmptyState, SubscriptionList, firstPaidDates } from "./components/SubscriptionList";
import { SubscriptionForm } from "./components/SubscriptionForm";
import { FOCUS_FALLBACK_ID } from "./components/useDialog";
import { toLoadError, useSubscriptionData } from "./hooks";
import { useI18n, type MessageKey } from "./i18n";
import { dayLabel, todayKey } from "./lib/dates";
import { dueItems, notify } from "./lib/browserNotify";
import { formatMoney } from "./lib/money";
import { signOut, useSession, type Session } from "./lib/session";
import { ThemeProvider, useTheme } from "./lib/theme";
import { VIEWS } from "./components/Header";
import type { NotificationSettings, ReminderDay } from "./api/types";

const BASE_KEY = "sts.base";
const readBase = (): Currency => {
  try { const v = localStorage.getItem(BASE_KEY); if (CURRENCIES.includes(v as Currency)) return v as Currency; } catch { /* ignore */ }
  return "TRY"; // US-06 / FR-09 default
};

type Modal = { type: "add" } | { type: "edit"; sub: Subscription } | { type: "delete"; sub: Subscription } | { type: "budget" } | { type: "notifications" } | { type: "summary" } | { type: "detail"; id: string } | { type: "palette" } | { type: "quick" } | { type: "tour" } | { type: "settings" } | { type: "shortcuts" } | null;

const TITLES: Record<View, [MessageKey, MessageKey]> = {
  dashboard: ["dashboard.title", "dashboard.subtitle"],
  subscriptions: ["list.title", "list.subtitle"],
  calendar: ["calendar.title", "calendar.subtitle"],
  simulator: ["simulator.title", "simulator.subtitle"],
};

/** Without a session the sign-in screen; a new session starts a fresh workspace (no data of the previous user). */
export function App() {
  return <ThemeProvider><Root /></ThemeProvider>;
}

function Root() {
  const session = useSession();
  // A password reset link (?reset=…) opens the reset form even in a browser that is still signed in.
  const [resetLink, setResetLink] = useState(() => new URLSearchParams(window.location.search).has("reset"));
  return session && !resetLink
    ? <Workspace key={session.token} session={session} />
    : <AuthScreen onLeaveReset={() => setResetLink(false)} />;
}

function Workspace({ session }: { session: Session }) {
  const { t, locale, setLocale } = useI18n();
  const [view, setViewState] = useState<View>("dashboard");
  // Item 23: pages cross-fade with the browser's View Transitions API where it exists and motion is allowed.
  // A running transition is skipped (never stacked) when another page is chosen or the window is
  // resized, and none may last longer than 600 ms: overlapping transitions could hold the page for
  // up to 4 s in Chrome (found while re-running the PR #109 QA script).
  // Every promise of a transition is handled: when Chrome aborts one (window resized, page hidden) or it
  // is skipped, `ready` and `updateCallbackDone` reject, and unhandled they show up as page errors
  // ("Transition was aborted because of invalid state", caught by the E2E smoke job on develop).
  type ViewTransitionLike = { skipTransition: () => void; finished: Promise<unknown>; ready?: Promise<unknown>; updateCallbackDone?: Promise<unknown> };
  const transition = useRef<ViewTransitionLike | null>(null);
  const skipTransition = useCallback(() => { transition.current?.skipTransition(); transition.current = null; }, []);
  useEffect(() => {
    window.addEventListener("resize", skipTransition);
    return () => window.removeEventListener("resize", skipTransition);
  }, [skipTransition]);
  // The page the user asked for last. A skipped transition still runs its update callback later, so
  // each request gets a number and only the newest one may change the page (QA P2: pressing 2 then 3
  // quickly showed page 2, because the skipped 2 landed after 3).
  const wanted = useRef<View>("dashboard");
  const navSeq = useRef(0);
  const setView = useCallback((v: View) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => ViewTransitionLike };
    if (v === wanted.current) return;
    wanted.current = v;
    const seq = ++navSeq.current;
    if (transition.current || !doc.startViewTransition || !canAnimate()) { skipTransition(); setViewState(v); return; }
    const tr = doc.startViewTransition(() => { if (seq === navSeq.current) flushSync(() => setViewState(v)); });
    transition.current = tr;
    tr.ready?.catch(() => undefined);
    tr.updateCallbackDone?.catch(() => undefined);
    const limit = window.setTimeout(() => { if (transition.current === tr) skipTransition(); }, 600);
    tr.finished.catch(() => undefined).finally(() => { window.clearTimeout(limit); if (transition.current === tr) transition.current = null; });
  }, [skipTransition]);
  const [base, setBase] = useState<Currency>(readBase);
  const [modal, setModal] = useState<Modal>(null);
  // Item 9: after a new account is registered on this device, a card offers the welcome tour once.
  // It does not open by itself, so nothing blocks the first screen (or scripted browser checks).
  const [tourOffer, setTourOffer] = useState(takeTourPending);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToastState] = useState<{ text: string; undo?: () => void } | null>(null);
  const setToast = (text: string | null, undo?: () => void) => setToastState(text === null ? null : { text, undo });
  const { data, subs, error, setError, refresh } = useSubscriptionData(base);
  const [reminderDays, setReminderDays] = useState<ReminderDay[] | null>(null);
  // Savings assistant → simulator with these subscriptions switched off (a new key restarts the view).
  const [simOff, setSimOff] = useState<{ ids: string[]; n: number }>({ ids: [], n: 0 });
  const simulate = (ids: string[]) => { setSimOff((p) => ({ ids, n: p.n + 1 })); setView("simulator"); };

  // Item 21: a soft light on the glass card border follows the pointer (fine pointers only).
  useEffect(() => {
    if (typeof window.matchMedia !== "function" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const move = (e: PointerEvent) => {
      const card = (e.target as Element | null)?.closest?.(".card:not(.hero)") as HTMLElement | null;
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", move, { passive: true });
    return () => document.removeEventListener("pointermove", move);
  }, []);

  // #69: the reminder days chosen in the settings also drive the browser notifications on this device.
  useEffect(() => {
    api.getNotificationSettings(locale).then((s) => setReminderDays(s.daysBefore), () => setReminderDays(null));
    // the days do not depend on the language; load them once
  }, []);
  useEffect(() => {
    if (!data || !reminderDays) return;
    const items = dueItems(data.forecast, data.subs, reminderDays);
    void notify(items, t("push.title"), (i) => (i.trial
      ? t("push.trial", { name: i.name, date: dayLabel(i.date, locale) })
      : t("push.payment", { name: i.name, amount: formatMoney(i.amount, locale, data.forecast.baseCurrency), date: dayLabel(i.date, locale) })));
  }, [data, reminderDays, t, locale]);

  useEffect(() => { document.title = t("app.name"); }, [t]);
  // A toast with "Undo" stays longer (item 5), so there is time to reach the button.
  useEffect(() => { if (toast) { const id = setTimeout(() => setToastState(null), toast.undo ? 7000 : 2600); return () => clearTimeout(id); } }, [toast]);
  const { toggle: toggleTheme, theme, glass, toggleGlass } = useTheme();
  // Ctrl+K / ⌘K opens the command palette from anywhere in the workspace (item 3).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setModal((m) => (m === null ? { type: "palette" } : m));
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  // Single-key shortcuts (listed in the "?" window). Never while typing, with a modifier, or while a
  // window or menu is open, so they cannot interfere with forms, dialogs or screen-reader keys.
  const keys = useRef({ modal, view, add: () => {}, setView: (_: View) => {} });
  useEffect(() => {
    const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
    const focusSoon = (find: () => HTMLElement | null, tries = 20) => {
      const el = find();
      if (el) { el.focus(); return; }
      if (tries > 0) window.setTimeout(() => focusSoon(find, tries - 1), 50);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
      if (keys.current.modal !== null || document.querySelector("[role=menu]")) return;
      const k = keys.current;
      const search = () => document.querySelector<HTMLInputElement>(".list-tools input[type=search]");
      if (e.key === "?") { e.preventDefault(); setModal({ type: "shortcuts" }); return; }
      // "/" needs Shift on some layouts (Turkish Q: Shift+7), so it is checked before the Shift rule.
      if (e.key === "/") {
        e.preventDefault();
        if (k.view !== "subscriptions") k.setView("subscriptions");
        focusSoon(search);
        return;
      }
      if (e.shiftKey) return;
      if (e.key === "n" || e.key === "N") { e.preventDefault(); k.add(); return; }
      const page = ["1", "2", "3", "4"].indexOf(e.key);
      if (page >= 0) { e.preventDefault(); k.setView(VIEWS[page]!); return; }
      if ((e.key === "j" || e.key === "k" || e.key === "J" || e.key === "K") && k.view === "subscriptions") {
        const links = Array.from(document.querySelectorAll<HTMLElement>("article.sub .sub-open"));
        if (links.length === 0) return;
        e.preventDefault();
        const row = (document.activeElement as HTMLElement | null)?.closest("article.sub");
        const at = row ? links.findIndex((l) => row.contains(l)) : -1;
        const down = e.key.toLowerCase() === "j";
        const next = at < 0 ? (down ? 0 : links.length - 1) : Math.max(0, Math.min(links.length - 1, at + (down ? 1 : -1)));
        links[next]!.focus();
        links[next]!.closest("article")?.scrollIntoView?.({ block: "nearest" });
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // PR D: printing (Ctrl+P or the palette) always uses the light, solid look, whatever is on screen;
  // the screen settings come back right after.
  useEffect(() => {
    const root = document.documentElement;
    let saved: { theme?: string; glass?: string } | null = null;
    const before = () => { if (!saved) saved = { theme: root.dataset.theme, glass: root.dataset.glass }; root.dataset.theme = "light"; root.dataset.glass = "solid"; };
    const after = () => {
      if (!saved) return;
      if (saved.theme) root.dataset.theme = saved.theme; else delete root.dataset.theme;
      if (saved.glass) root.dataset.glass = saved.glass; else delete root.dataset.glass;
      saved = null;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => { window.removeEventListener("beforeprint", before); window.removeEventListener("afterprint", after); };
  }, []);

  // Team request: say what a base-currency switch does. Totals and charts come back converted from the
  // API; each subscription keeps the price and currency it was entered with (by design, US-06).
  const chooseBase = (c: Currency) => {
    // #137: a message that offers Undo (just cancelled or paused) is never replaced by this one;
    // the note on the Subscriptions page still explains the currency rule.
    if (c !== base) setToastState((cur) => (cur?.undo ? cur : { text: t("currency.switched", { c }) }));
    setBase(c);
    try { localStorage.setItem(BASE_KEY, c); } catch { /* ignore */ }
  };

  // After a write the data is refreshed BEFORE the dialog closes, so focus can return to a control
  // that still exists (or to the page heading if the row is gone, #55).

  const save = async (body: NewSubscription | UpdateSubscription) => {
    if (modal?.type !== "edit") {
      await api.createSubscription(locale, body as NewSubscription);
      await refresh();
      setModal(null);
      setToast(t("toast.created"));
      return;
    }
    const before = modal.sub;
    const updated = await api.updateSubscription(locale, before.id, body as UpdateSubscription);
    await refresh();
    setModal(null);
    // #102 (QA on the edit flow): a status changed in the edit form gets the same message and Undo as
    // the row buttons. Undo puts back the previous status only; the other edits stay.
    const after = { ...before, ...(body as UpdateSubscription), ...(updated ?? {}) } as Subscription;
    if (after.status === before.status) { setToast(t("toast.updated")); return; }
    setToast(`${t("toast.updated")} ${statusMessage(before, after)}`,
      () => { setToastState(null); void changeStatus(after, before.status, false); });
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

  /** "Status changed to X." plus, for a trial that is cancelled, the avoided first charge (#102). */
  const statusMessage = (before: Subscription, after: Subscription) => {
    const changed = t("toast.statusChanged", { status: t(`status.${after.status}`) });
    const avoided = after.status === "CANCELLED" && before.status !== "CANCELLED" && inTrial(after);
    return avoided ? `${changed} ${t("simulator.trialAvoided", { name: after.name, amount: formatMoney(after.price, locale, after.currency) })}` : changed;
  };

  const changeStatus = async (s: Subscription, status: SubscriptionStatus, undoable = true) => {
    if (busyId) return;
    setBusyId(s.id);
    try {
      await api.updateSubscription(locale, s.id, { status });
      await refresh();
      setModal(null);
      // Item 5: a status change can be undone from the toast (PATCH back to the previous status).
      // Deleting keeps its confirmation dialog (US-05), because a delete cannot be undone.
      const before = s.status;
      // #102: cancelling a subscription that is still in its free trial avoids its first charge
      // (the stored price, in its own currency; the same wording as the simulator).
      setToast(statusMessage(s, { ...s, status }),
        undoable && before !== status ? () => { setToastState(null); void changeStatus({ ...s, status }, before, false); } : undefined);
    } catch (e) {
      await refresh();
      setModal(null);
      setError(toLoadError(e)); // after refresh(), which would otherwise clear the banner
    } finally {
      setBusyId(null);
    }
  };

  // PR D: "Try with sample data" on an empty account. Normal POSTs; a 409 (same name already there)
  // is skipped, any other error stops and shows the usual banner.
  const [sampleBusy, setSampleBusy] = useState(false);
  const trySample = async () => {
    if (sampleBusy) return;
    setSampleBusy(true);
    let added = 0;
    try {
      for (const body of sampleSubscriptions(todayKey(), t("sample.suffix"))) {
        try { await api.createSubscription(locale, body); added++; }
        catch (e) { if (!(e instanceof ApiProblem && e.problem.status === 409)) throw e; }
      }
      await refresh();
      setToast(t("sample.done", { n: added }));
    } catch (e) {
      await refresh();
      setError(toLoadError(e));
    } finally {
      setSampleBusy(false);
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
  keys.current = { modal, view, add, setView };
  const loaded = data !== null;
  const empty = loaded && data.subs.length === 0;
  // Texts the UI knows are rendered from the code, so the banner follows a language switch.
  const titleKey = error?.kind === "api" ? localTitleKey(error.code) : undefined;
  const detailKey = error?.kind === "api" ? localDetailKey(error.code) : undefined;
  const bannerTitle = !error ? "" : error.kind === "network" ? t("banner.networkTitle") : titleKey ? t(titleKey) : error.title;
  const bannerDetail = !error ? "" : error.kind === "network" ? t("api.NETWORK.detail") : detailKey ? t(detailKey) : error.detail;
  const [title, subtitle] = TITLES[view];

  const ico = (d: string) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={d} /></svg>;
  const otherLocale: Locale = locale === "tr-TR" ? "en-US" : "tr-TR";
  const commands: Command[] = [
    ...VIEWS.map((v) => ({ id: `go-${v}`, group: t("palette.groupGo"), label: t(`nav.${v}`), keywords: `${t("palette.goTo")} ${v}`, icon: ico("M5 12h14M13 6l6 6-6 6"), run: () => setView(v) })),
    { id: "add", group: t("palette.groupActions"), label: t("action.add"), icon: ico("M12 5v14M5 12h14"), hint: "N", run: add },
    { id: "notify", group: t("palette.groupActions"), label: t("notify.open"), icon: ico("M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"), run: () => setModal({ type: "notifications" }) },
    { id: "budget", group: t("palette.groupActions"), label: t("palette.budget"), icon: ico("M3 12h18M12 3v18"), run: () => setModal({ type: "budget" }) },
    { id: "summary", group: t("palette.groupActions"), label: t("wrapped.open", { year: new Date().getFullYear() }), icon: ico("M12 3l2.6 5.6L20 9.3l-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.4-.7z"), run: () => setModal({ type: "summary" }) },
    { id: "theme", group: t("palette.groupPrefs"), label: t(theme === "dark" ? "theme.toLight" : "theme.toDark"), icon: ico("M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"), run: toggleTheme },
    { id: "glass", group: t("palette.groupPrefs"), label: t(glass === "glass" ? "glass.toSolid" : "glass.toGlass"), keywords: "glass cam transparency şeffaflık blur düz solid", icon: ico("M3 8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM7 15l8-8"), run: toggleGlass },
    { id: "lang", group: t("palette.groupPrefs"), label: t("palette.language", { lang: otherLocale === "tr-TR" ? "Türkçe" : "English" }), keywords: "language dil türkçe english", icon: ico("M3 5h12M9 3v2m1.05 9.5A18 18 0 0 1 6.4 9M12.5 18h7M14 21l5-10 5 10"), run: () => setLocale(otherLocale) },
    ...CURRENCIES.filter((c) => c !== base).map((c) => ({ id: `cur-${c}`, group: t("palette.groupPrefs"), label: t("palette.currency", { currency: c }), keywords: "currency para birimi", icon: ico("M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"), run: () => chooseBase(c) })),
    ...(data?.subs ?? []).map((sub) => ({ id: `sub-${sub.id}`, group: t("palette.groupSubs"), label: sub.name, hint: formatMoney(sub.price, locale, sub.currency), keywords: t(`category.${sub.category}`), icon: <Avatar name={sub.name} category={sub.category} size={22} />, run: () => setModal({ type: "detail", id: sub.id }) })),
    { id: "print", group: t("palette.groupActions"), label: t("print.open"), hint: isMac() ? "⌘P" : "Ctrl P", keywords: "print yazdır pdf", icon: ico("M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6z"), run: () => window.setTimeout(() => window.print(), 50) },
    { id: "settings", group: t("palette.groupPrefs"), label: t("settings.open"), keywords: "settings ayarlar theme tema dil language currency para", icon: ico("M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 13.7H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10.3 3V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"), run: () => setModal({ type: "settings" }) },
    { id: "shortcuts", group: t("palette.groupPrefs"), label: t("shortcuts.open"), hint: "?", keywords: "keyboard klavye kısayol shortcuts", icon: ico("M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10"), run: () => setModal({ type: "shortcuts" }) },
    { id: "tour", group: t("palette.groupPrefs"), label: t("palette.tour"), keywords: "help yardım tour tur", icon: ico("M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"), run: () => setModal({ type: "tour" }) },
    { id: "logout", group: t("palette.groupPrefs"), label: t("auth.logout"), icon: ico("M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"), run: () => signOut() },
  ];
  const detailSub = modal?.type === "detail" ? data?.subs.find((x) => x.id === modal.id) : undefined;

  return (
    <>
      <Header view={view} onView={setView} base={base} onBase={chooseBase} onNotifications={() => setModal({ type: "notifications" })} email={session.email} onSignOut={() => signOut()}
        onPalette={() => setModal({ type: "palette" })} onSettings={() => setModal({ type: "settings" })} />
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
          <div className="page-head" data-print={t("print.meta", { date: dayLabel(todayKey(), locale), currency: base })}>
            <div>
              <h1 id={FOCUS_FALLBACK_ID} tabIndex={-1}>{t(title)}</h1>
              <p>{t(subtitle)}</p>
            </div>
            <button type="button" className="btn primary" onClick={add}>+ {t("action.add")}</button>
          </div>
          {tourOffer && (
            <section className="card tour-offer" aria-labelledby="tour-offer-title">
              <div className="tour-offer-ico" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l1.9 5.8H20l-4.9 3.6 1.9 5.8-5-3.6-5 3.6 1.9-5.8L4 8.8h6.1z" /></svg>
              </div>
              <div className="grow">
                <h2 id="tour-offer-title">{t("tour.offer.title")}</h2>
                <p>{t("tour.offer.body")}</p>
              </div>
              <button type="button" className="btn primary" onClick={() => { setTourOffer(false); setModal({ type: "tour" }); }}>{t("tour.offer.start")}</button>
              <button type="button" className="btn ghost" onClick={() => setTourOffer(false)}>{t("tour.offer.later")}</button>
            </section>
          )}
          {!loaded && !error && <><p className="help" role="status" aria-busy="true">{t("loading.text")}</p><Skeleton /></>}
          {loaded && empty && <EmptyState onAdd={add} onQuick={() => setModal({ type: "quick" })} onSample={() => void trySample()} sampleBusy={sampleBusy} />}
          {loaded && !empty && view === "dashboard" && (
            <Dashboard data={data} email={session.email} onBudget={() => setModal({ type: "budget" })} onRemoveBudget={() => void removeBudget()}
              onSimulate={simulate} onSummary={() => setModal({ type: "summary" })} />
          )}
          {loaded && !empty && view === "subscriptions" && (
            <SubscriptionList subs={data.subs} busyId={busyId} onAdd={add} onOpen={(sub) => setModal({ type: "detail", id: sub.id })} onEdit={(sub) => setModal({ type: "edit", sub })} onStatus={(sub, st) => void changeStatus(sub, st)} onDelete={(sub) => setModal({ type: "delete", sub })}
              base={base} firstPaid={firstPaidDates(data.forecast.months.flatMap((m) => m.payments), todayKey())} onExported={(n, kind) => setToast(t(kind === "xlsx" ? "list.exportedXlsx" : "list.exported", { n }))} />
          )}
          {loaded && !empty && view === "calendar" && <CalendarView forecast={data.forecast} />}
          {loaded && !empty && view === "simulator" && <SimulatorView key={simOff.n} initialOff={simOff.ids} subs={data.subs} base={base} onError={setError} />}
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
      {modal?.type === "quick" && (
        <QuickStart onClose={() => { setModal(null); void refresh(); }} onCreate={(body) => api.createSubscription(locale, body).then(() => undefined)}
          onDone={(n) => { void refresh().then(() => { setModal(null); setToast(doneMessage(t, n)); }); }} />
      )}
      {modal?.type === "summary" && data && <SummaryCard data={data} onClose={() => setModal(null)} />}
      {modal?.type === "tour" && <Tour onClose={() => setModal(null)} />}
      {modal?.type === "settings" && (
        <SettingsDialog base={base} onBase={chooseBase} onClose={() => setModal(null)}
          onShortcuts={() => setModal({ type: "shortcuts" })} onTour={() => setModal({ type: "tour" })} />
      )}
      {modal?.type === "shortcuts" && <ShortcutsDialog onClose={() => setModal(null)} />}
      {modal?.type === "palette" && <CommandPalette commands={commands} onClose={() => setModal(null)} />}
      {detailSub && data && (
        <SubscriptionDetail sub={detailSub} forecast={data.forecast} base={base} reminderDays={reminderDays} busy={busyId === detailSub.id}
          onClose={() => setModal(null)} onEdit={() => setModal({ type: "edit", sub: detailSub })}
          onStatus={(st) => void changeStatus(detailSub, st)} onSimulate={() => { setModal(null); simulate([detailSub.id]); }}
          onDelete={() => setModal({ type: "delete", sub: detailSub })} />
      )}
      {toast && (
        <div className="toast-box">
          {/* Item 24: the 7 s undo window as a shrinking line. It has no text and is aria-hidden, so the
              status message reads the same; it sits in the status element, where the PR #109 QA script looks. */}
          <span className="toast" role="status">{toast.text}{toast.undo && <span className="toast-time" aria-hidden="true" key={toast.text} />}</span>
          {toast.undo && <button type="button" className="toast-undo" onClick={toast.undo}>{t("toast.undo")}</button>}
        </div>
      )}
    </>
  );
}
