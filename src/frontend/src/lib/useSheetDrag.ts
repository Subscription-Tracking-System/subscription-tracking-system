import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { canAnimate } from "./motion";

/** Same breakpoint as the bottom-sheet layout in styles.css. */
export const SHEET_DRAG_QUERY = "(max-width: 620px)";

const mobile = () => typeof window.matchMedia === "function" && window.matchMedia(SHEET_DRAG_QUERY).matches;

/**
 * Drag-to-close for the detail panel on phones: pull the handle or the title area down and let go.
 * Far enough (a quarter of the panel, at most 140 px) or a quick flick closes it; otherwise it springs
 * back. It is an extra way to close: the Close button and Escape work as before, and on wider screens
 * (side panel) nothing changes. Buttons and links in the dragged area keep working as normal.
 */
export function useSheetDrag(sheet: RefObject<HTMLElement | null>, onClose: () => void) {
  const drag = useRef<{ id: number; y: number; t: number; dy: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const set = (transform: string, transition: string) => {
    const el = sheet.current;
    if (!el) return;
    el.style.transition = transition;
    el.style.transform = transform;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    const el = sheet.current;
    if (!el || e.button !== 0 || !mobile() || el.scrollTop > 0) return;
    if ((e.target as Element).closest("button, a, input, select, textarea")) return;
    drag.current = { id: e.pointerId, y: e.clientY, t: e.timeStamp, dy: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    el.classList.add("dragging");
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    // Downwards follows the finger; upwards gives a little resistance.
    const raw = e.clientY - d.y;
    d.dy = raw >= 0 ? raw : raw / 6;
    set(`translateY(${d.dy}px)`, "none");
  };

  const end = (e: ReactPointerEvent<HTMLElement>, cancelled: boolean) => {
    const d = drag.current;
    const el = sheet.current;
    if (!d || d.id !== e.pointerId || !el) return;
    drag.current = null;
    el.classList.remove("dragging");
    const speed = d.dy / Math.max(1, e.timeStamp - d.t); // px per ms
    const far = d.dy > Math.min(140, el.offsetHeight / 4);
    if (!cancelled && (far || (speed > 0.6 && d.dy > 30))) {
      if (!canAnimate()) { close.current(); return; }
      set("translateY(100%)", "transform .2s cubic-bezier(.4,0,1,1)");
      timer.current = window.setTimeout(() => close.current(), 190);
      return;
    }
    set("", canAnimate() ? "transform .4s cubic-bezier(.22,1.3,.36,1)" : "none");
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => end(e, false),
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => end(e, true),
  };
}
