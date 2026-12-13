import { useEffect, useRef, useState, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Element that receives focus when the opener is gone (e.g. its row was deleted). */
export const FOCUS_FALLBACK_ID = "page-title";

const focusables = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.closest("[inert]"));

/**
 * Modal dialog behaviour from the WAI-ARIA dialog pattern:
 * - the rest of the page is `inert` while the dialog is open, so Tab cannot reach it (#54),
 * - Tab and Shift+Tab cycle inside the dialog (#54),
 * - Escape closes the dialog (#55),
 * - focus returns to the control that opened the dialog, or to the page heading if that control
 *   no longer exists (#55).
 *
 * `ref` points at the dialog element (role="dialog" / "alertdialog"), which sits inside `.overlay`.
 */
export function useDialog(ref: RefObject<HTMLElement>, onClose: () => void) {
  // Read during the first render, before autoFocus moves focus into the dialog.
  const [opener] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const overlay = dialog.closest<HTMLElement>(".overlay") ?? dialog;

    // 1) Background becomes inert (and hidden from assistive technology).
    const background = overlay.parentElement
      ? Array.from(overlay.parentElement.children).filter((el): el is HTMLElement => el !== overlay && el instanceof HTMLElement)
      : [];
    const previous = background.map((el) => [el.getAttribute("inert"), el.getAttribute("aria-hidden")] as const);
    background.forEach((el) => { el.setAttribute("inert", ""); el.setAttribute("aria-hidden", "true"); });

    // 2) Focus starts inside the dialog (autoFocus normally did this already).
    if (!dialog.contains(document.activeElement)) (dialog.querySelector<HTMLElement>("[autofocus]") ?? focusables(dialog)[0] ?? dialog).focus();

    // 3) Escape closes, Tab is kept inside.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables(dialog);
      if (items.length === 0) { e.preventDefault(); dialog.focus(); return; }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement as HTMLElement | null;
      const inside = active !== null && dialog.contains(active);
      if (e.shiftKey && (!inside || active === first)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (!inside || active === last)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      background.forEach((el, i) => {
        const [inert, hidden] = previous[i]!;
        if (inert === null) el.removeAttribute("inert"); else el.setAttribute("inert", inert);
        if (hidden === null) el.removeAttribute("aria-hidden"); else el.setAttribute("aria-hidden", hidden);
      });
      // 4) Give focus back to the opener; fall back to the page heading if it is gone or disabled.
      const usable = opener && opener !== document.body && opener.isConnected && !(opener as HTMLButtonElement).disabled;
      const target = usable ? opener : document.getElementById(FOCUS_FALLBACK_ID);
      target?.focus();
    };
  }, [ref, opener]);
}
