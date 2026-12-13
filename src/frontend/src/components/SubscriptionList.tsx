import { useEffect, useId, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { CATEGORIES, STATUSES, type Currency, type Subscription, type SubscriptionStatus } from "../api/types";
import { useI18n } from "../i18n";
import { daysBetween, todayKey } from "../lib/dates";
import { formatDate, formatMoney } from "../lib/money";
import { Avatar } from "./Avatar";
import { downloadText, readerLocale, subscriptionsCsv, subscriptionsXlsx, XLSX_TYPE, type CsvLabels } from "../lib/csv";
import { useThumb } from "../lib/useThumb";
import { EmptyListArt } from "./Illustrations";
import { finalPayment } from "../lib/finalPayment";
import { RowMenu, type RowMenuItem } from "./RowMenu";
import { FOCUS_FALLBACK_ID } from "./useDialog";

interface Props {
  subs: Subscription[];
  /** Row whose status change or deletion is in flight; its buttons are disabled meanwhile. */
  busyId?: string | null;
  onAdd: () => void;
  onEdit: (s: Subscription) => void;
  onStatus: (s: Subscription, status: SubscriptionStatus) => void;
  onDelete: (s: Subscription) => void;
  /** Opens the detail panel (item 6). */
  onOpen?: (s: Subscription) => void;
  /** Called after the CSV download with the number of rows (item 8). */
  onExported?: (n: number, kind?: "csv" | "xlsx") => void;
  /** Base currency of the totals, for the note that prices stay in their own currency. */
  base?: Currency;
  /**
   * Date of each subscription's next paid payment, from GET /dashboard/forecast (which skips the free
   * payments inside a trial). During a trial the row shows it as "First charge" instead of the stored
   * renewal date, which can fall inside the trial (MVP validation: 25 Dec renewal, 31 Dec trial end).
   */
  firstPaid?: Readonly<Record<string, string>>;
}

type SortKey = "added" | "name" | "renewal";
/** Case and accent insensitive, so "spo" finds "Spotify" and "muzik" finds "Müzik". */
const fold = (s: string, locale: string) => s.toLocaleLowerCase(locale).normalize("NFD").replace(/\p{Diacritic}/gu, "");

export function SubscriptionList({ subs, busyId = null, onAdd, onEdit, onStatus, onDelete, onOpen, onExported, base, firstPaid }: Props) {
  const { t, locale } = useI18n();
  const [filter, setFilter] = useState<"ALL" | SubscriptionStatus>("ALL");
  // Sliding pill behind the pressed filter (visual only).
  const filtersRef = useRef<HTMLDivElement>(null);
  const thumb = useThumb(filtersRef, filter);
  // Items 7 and 8: search by name or category, sort by name or renewal date. Sorting by price is left
  // out on purpose: comparing prices in different currencies would mean converting them in the UI.
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("added");
  const searchId = useId(), sortId = useId();
  const needle = fold(query.trim(), locale);
  const matched = subs.filter((s) => (filter === "ALL" || s.status === filter) && (!needle || fold(`${s.name} ${t(`category.${s.category}`)}`, locale).includes(needle)));
  const shown = sort === "added" ? matched : [...matched].sort((a, b) =>
    sort === "name" ? a.name.localeCompare(b.name, locale, { sensitivity: "base" }) : a.renewalDate.localeCompare(b.renewalDate) || a.name.localeCompare(b.name, locale));
  const exportLabels = (): CsvLabels => ({
    header: (["name", "category", "price", "currency", "cycle", "renewal", "status", "trialEnds"] as const).map((k) => t(`csv.${k}`)),
    category: (s) => t(`category.${s.category}`), cycle: (s) => t(`cycle.${s.billingCycle}`), status: (s) => t(`status.${s.status}`),
  });
  const exportCsv = () => {
    // Separators follow the computer that opens the file (Excel), labels follow the app language.
    downloadText(subscriptionsCsv(shown, readerLocale(), exportLabels()), `subscriptions-${todayKey()}.csv`);
    onExported?.(shown.length);
  };
  // Excel file with real cells: readable whatever the language of the app or of Excel.
  const exportXlsx = () => {
    downloadText(subscriptionsXlsx(shown, exportLabels(), t("nav.subscriptions")), `subscriptions-${todayKey()}.xlsx`, XLSX_TYPE);
    onExported?.(shown.length, "xlsx");
  };
  // #66 (SRS v0.6 US-07): optional view of the list grouped by category, in the fixed category order.
  const [grouped, setGrouped] = useState(false);
  const groups = CATEGORIES.map((c) => ({ category: c, items: shown.filter((s) => s.category === c) })).filter((g) => g.items.length > 0);
  const today = todayKey();
  /** Feature 2: "Trial: 5 days left" while a free trial runs. */
  const trialText = (s: Subscription) => {
    if (!s.trialEndsAt || s.status === "CANCELLED") return null; // a cancelled trial has no countdown
    const left = daysBetween(today, s.trialEndsAt.slice(0, 10));
    if (left < 0) return null;
    return left === 0 ? t("list.trialToday") : left === 1 ? t("list.trialTomorrow") : t("list.trialDays", { n: left });
  };
  // The Pause/Resume button that was pressed is replaced after the change; keep keyboard focus in
  // the same row (on its Edit button) instead of losing it to the page body.
  const lastRow = useRef<string | null>(null);
  useEffect(() => {
    if (busyId !== null || lastRow.current === null) return;
    const id = lastRow.current;
    lastRow.current = null;
    if (document.activeElement && document.activeElement !== document.body) return;
    const row = Array.from(document.querySelectorAll<HTMLElement>("article.sub")).find((el) => el.dataset.testid === `sub-${id}`);
    // The row may be hidden by the status filter now; then fall back to the page heading.
    (row?.querySelector<HTMLElement>(".sub-actions button") ?? document.getElementById(FOCUS_FALLBACK_ID))?.focus();
  }, [busyId]);
  // Context menu (right-click, long-press, Menu key or Shift+F10 on a row). It offers the row's own
  // actions in the same order, plus "Show details"; the row's buttons are unchanged.
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const press = useRef<{ id: number; x: number; y: number; timer: number } | null>(null);
  const swallowClick = useRef(false);
  useEffect(() => () => { if (press.current) window.clearTimeout(press.current.timer); }, []);
  const rowEl = (id: string) => Array.from(document.querySelectorAll<HTMLElement>("article.sub")).find((el) => el.dataset.testid === `sub-${id}`);
  /** Where focus goes back to: the row's name link, or its first button when there is no detail panel. */
  const rowFocus = (id: string) => rowEl(id)?.querySelector<HTMLElement>(".sub-open, .sub-actions button") ?? null;
  const openMenu = (s: Subscription, x: number, y: number) => setMenu({ id: s.id, x, y });
  const closeMenu = (restore: boolean) => {
    const id = menu?.id;
    setMenu(null);
    if (restore && id) rowFocus(id)?.focus();
  };
  const menuHandlers = (s: Subscription) => ({
    onContextMenu: (e: ReactMouseEvent<HTMLElement>) => {
      e.preventDefault();
      // From the keyboard the event has no pointer position: open at the row's name instead.
      if (e.clientX === 0 && e.clientY === 0) {
        const r = (rowFocus(s.id) ?? e.currentTarget).getBoundingClientRect();
        openMenu(s, r.left, r.bottom + 4);
      } else openMenu(s, e.clientX, e.clientY);
    },
    // Long-press on touch screens (iOS does not send contextmenu for it).
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      swallowClick.current = false;
      if (e.pointerType === "mouse" || (e.target as Element).closest("button, input, select")) return;
      if (press.current) window.clearTimeout(press.current.timer);
      const { clientX: x, clientY: y } = e;
      press.current = { id: e.pointerId, x, y, timer: window.setTimeout(() => {
        press.current = null;
        swallowClick.current = true;
        window.setTimeout(() => { swallowClick.current = false; }, 800);
        openMenu(s, x, y);
      }, 500) };
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const p = press.current;
      if (p && p.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) { window.clearTimeout(p.timer); press.current = null; }
    },
    onPointerUp: () => { if (press.current) { window.clearTimeout(press.current.timer); press.current = null; } },
    onPointerCancel: () => { if (press.current) { window.clearTimeout(press.current.timer); press.current = null; } },
    // The finger lifting after a long-press must not also open the detail panel.
    onClickCapture: (e: ReactMouseEvent<HTMLElement>) => { if (swallowClick.current) { swallowClick.current = false; e.preventDefault(); e.stopPropagation(); } },
  });
  const menuSub = menu ? subs.find((s) => s.id === menu.id) : undefined;
  const menuItems = (s: Subscription): RowMenuItem[] => {
    // Focus goes back to the row first, so a dialog opened from the menu returns focus there.
    const run = (fn: () => void) => () => { setMenu(null); rowFocus(s.id)?.focus(); fn(); };
    const status = (st: SubscriptionStatus) => run(() => { lastRow.current = s.id; onStatus(s, st); });
    const busy = busyId === s.id;
    const items: RowMenuItem[] = [];
    if (onOpen) items.push({ key: "details", label: t("menu.details"), run: run(() => onOpen(s)) });
    items.push({ key: "edit", label: t("action.edit"), run: run(() => onEdit(s)) });
    if (s.status === "ACTIVE") items.push({ key: "pause", label: t("action.pause"), disabled: busy, run: status("PAUSED") });
    else items.push({ key: "resume", label: t("action.resume"), disabled: busy, run: status("ACTIVE") });
    if (s.status !== "CANCELLED") items.push({ key: "cancel", label: t("action.markCancelled"), disabled: busy, run: status("CANCELLED") });
    items.push({ key: "delete", label: t("action.delete"), danger: true, disabled: busy, run: run(() => onDelete(s)) });
    return items;
  };

  const btn = (s: Subscription, status: SubscriptionStatus, label: string) => (
    <button type="button" className="btn ghost small" disabled={busyId === s.id} onClick={() => { lastRow.current = s.id; onStatus(s, status); }}>{label}</button>
  );

  const row = (s: Subscription) => (
    <article className={`sub${menu?.id === s.id ? " menu-open" : ""}`} key={s.id} data-testid={`sub-${s.id}`} aria-busy={busyId === s.id} {...menuHandlers(s)}>
      <div className="sub-main">
        <Avatar name={s.name} category={s.category} />
        <div className="sub-id">
          <h3 className="sub-name">
            {/* A link, not a button: the row keeps its button order (Edit first … Delete last). */}
            {onOpen ? <a className="sub-open" href={`#subscription-${s.id}`} onClick={(e) => { e.preventDefault(); onOpen(s); }}>{s.name}</a> : s.name}
          </h3>
          <p className="sub-meta">{t(`cycle.${s.billingCycle}`)} · <span className={`cat-text cat-${s.category}`}>{t(`category.${s.category}`)}</span></p>
          {trialText(s) && <span className="badge TRIAL">{trialText(s)}</span>}
        </div>
      </div>
      <div className="sub-price"><strong>{formatMoney(s.price, locale, s.currency)}</strong><span>{t(s.billingCycle === "YEARLY" ? "cycle.perYear" : "cycle.perMonth")}</span></div>
      {/* Cancelled: the date is when access ends, not a renewal (final payment feature). */}
      {(() => {
        const fp = finalPayment(s, today);
        const first = inTrial(s, today) ? firstPaid?.[s.id] : undefined;
        if (!fp && first) return <div className="sub-renew"><span className="lbl">{t("list.firstCharge")}</span>{formatDate(first, locale)}</div>;
        if (!fp) return <div className="sub-renew"><span className="lbl">{t("list.renews")}</span>{formatDate(s.renewalDate, locale)}</div>;
        return <div className="sub-renew"><span className="lbl">{t(fp.daysLeft < 0 ? "list.accessEnded" : "list.accessEnds")}</span>{formatDate(fp.endsOn, locale)}</div>;
      })()}
      <span className={`badge sub-status ${s.status}`}>{t(`status.${s.status}`)}</span>
      <div className="sub-actions">
        <button type="button" className="btn ghost small" onClick={() => onEdit(s)}>{t("action.edit")}</button>
        {s.status === "ACTIVE" && btn(s, "PAUSED", t("action.pause"))}
        {s.status !== "ACTIVE" && btn(s, "ACTIVE", t("action.resume"))}
        {s.status !== "CANCELLED" && btn(s, "CANCELLED", t("action.markCancelled"))}
        <button type="button" className="btn danger small" disabled={busyId === s.id} onClick={() => onDelete(s)}>{t("action.delete")}</button>
      </div>
    </article>
  );

  if (subs.length === 0) return <EmptyState onAdd={onAdd} />;
  return (
    <>
      <div className="list-toolbar">
      <div className={`filters seg-slide${thumb ? " has-thumb" : ""}`} role="group" aria-label={t("list.filterLabel")} ref={filtersRef}>
        {thumb && <span className="seg-thumb" style={thumb} aria-hidden="true" />}
        {(["ALL", ...STATUSES] as const).map((f) => (
          <button type="button" key={f} className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f === "ALL" ? t("filter.all") : t(`status.${f}`)}
          </button>
        ))}
      </div>
      <button type="button" className="chip" aria-pressed={grouped} onClick={() => setGrouped((g) => !g)}>{t("list.groupByCategory")}</button>
      </div>
      <div className="list-tools">
        <div className="search-field">
          <label htmlFor={searchId} className="sr-only">{t("list.search")}</label>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>
          <input id={searchId} type="search" className="input" value={query} placeholder={t("list.searchPlaceholder")} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
        </div>
        <label htmlFor={sortId} className="sr-only">{t("list.sort")}</label>
        <select id={sortId} className="select" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
          <option value="added">{t("list.sortAdded")}</option>
          <option value="name">{t("list.sortName")}</option>
          <option value="renewal">{t("list.sortRenewal")}</option>
        </select>
        <button type="button" className="btn ghost" onClick={exportXlsx} disabled={shown.length === 0}>{t("list.exportXlsx")}</button>
        <button type="button" className="btn ghost" onClick={exportCsv} disabled={shown.length === 0}>{t("list.exportCsv")}</button>
      </div>
      {base && <p className="help list-note" data-testid="currency-note">{t("list.currencyNote", { base })}</p>}
      {shown.length === 0 ? <div className="card empty"><p>{needle ? t("list.noMatch", { q: query.trim() }) : t("empty.filtered")}</p></div> : grouped ? (
        <div className="groups" data-testid="grouped-list">
          {groups.map((g) => (
            <section key={g.category} className="cat-group" aria-labelledby={`grp-${g.category}`}>
              <h2 className="cat-group-title" id={`grp-${g.category}`}>
                <span className={`cat-dot cat-${g.category}`} aria-hidden="true" />
                {t(`category.${g.category}`)} <span className="cat-group-count">{t("list.groupCount", { n: g.items.length })}</span>
              </h2>
              <div className="list">{g.items.map((s) => row(s))}</div>
            </section>
          ))}
        </div>
      ) : (
        <div className="list">
          {shown.map((s) => row(s))}
        </div>
      )}
      {menu && menuSub && (
        <RowMenu label={t("menu.label", { name: menuSub.name })} x={menu.x} y={menu.y} items={menuItems(menuSub)} onClose={closeMenu} />
      )}
    </>
  );
}

/** No subscriptions yet. UI refresh, item 11: besides the normal form, a quick start with popular services. */
export function EmptyState({ onAdd, onQuick, onSample, sampleBusy = false }: { onAdd: () => void; onQuick?: () => void; onSample?: () => void; sampleBusy?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="card empty">
      <EmptyListArt />
      <h2>{t("empty.title")}</h2>
      <p>{t("empty.body")}</p>
      <div className="empty-actions">
        {onQuick && <button type="button" className="btn primary" onClick={onQuick}>{t("quick.open")}</button>}
        <button type="button" className={`btn ${onQuick ? "ghost" : "primary"}`} onClick={onAdd}>{t("action.add")}</button>
        {/* PR D: example subscriptions through the normal POST, clearly named "(sample)". */}
        {onSample && <button type="button" className="btn ghost" onClick={onSample} disabled={sampleBusy} aria-describedby="sample-hint">{t(sampleBusy ? "sample.busy" : "sample.try")}</button>}
      </div>
      {onSample && <p className="help sample-hint" id="sample-hint">{t("sample.hint")}</p>}
    </div>
  );
}

/** A free trial that has not ended yet (cancelled subscriptions show when access ends instead). */
export const inTrial = (s: Subscription, today: string) =>
  s.status !== "CANCELLED" && s.trialEndsAt !== undefined && s.trialEndsAt.slice(0, 10) >= today;

/** First upcoming payment per subscription in the forecast; trial payments are not in it (they are free). */
export function firstPaidDates(payments: readonly { subscriptionId: string; date: string }[], today: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of payments) {
    const d = p.date.slice(0, 10);
    if (d >= today && (out[p.subscriptionId] === undefined || d < out[p.subscriptionId]!)) out[p.subscriptionId] = d;
  }
  return out;
}
