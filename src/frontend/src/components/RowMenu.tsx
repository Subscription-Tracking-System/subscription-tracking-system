import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";

export interface RowMenuItem {
  key: string;
  label: string;
  danger?: boolean;
  disabled?: boolean;
  run: () => void;
}

interface Props {
  /** Accessible name of the menu, e.g. "Actions for Netflix". */
  label: string;
  /** Viewport point the menu opens at (pointer position, or the row's corner for the keyboard). */
  x: number;
  y: number;
  items: RowMenuItem[];
  /** Closes the menu. `restore` is true when focus should go back to the row (Escape, Tab, click outside). */
  onClose: (restore: boolean) => void;
}

/**
 * Glass context menu for a subscription row (right-click, long-press, or the Menu key / Shift+F10).
 * It only offers the actions the row already has, in the same order, plus "Show details"; the row's
 * buttons stay as they are. WAI-ARIA menu pattern: focus starts on the first item, Up/Down/Home/End
 * move, Enter/Space run, Escape closes, Tab/Shift+Tab close and move on. Delete still goes through the confirmation dialog.
 */
export function RowMenu({ label, x, y, items, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  const close = useRef(onClose);
  close.current = onClose;

  // Keep the whole menu inside the viewport.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight, m = 8;
    const vw = window.innerWidth;
    // On phones the page menu is a bar fixed at the bottom; keep the menu above it.
    const nav = document.querySelector<HTMLElement>(".nav");
    const navTop = nav && getComputedStyle(nav).position === "fixed" ? nav.getBoundingClientRect().top : Infinity;
    const bottom = Math.min(window.innerHeight, navTop > window.innerHeight / 2 ? navTop : Infinity) - m;
    const top = y + h > bottom ? Math.min(y - h, bottom - h) : y;
    setPos({ left: Math.max(m, Math.min(x, vw - w - m)), top: Math.max(m, top) });
    el.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus();
  }, [x, y]);

  // Click or touch outside, scrolling, resizing or leaving the window close it.
  useEffect(() => {
    const outside = (e: Event) => { if (!ref.current?.contains(e.target as Node)) close.current(false); };
    const away = () => close.current(false);
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("resize", away);
    window.addEventListener("blur", away);
    window.addEventListener("scroll", away, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("resize", away);
      window.removeEventListener("blur", away);
      window.removeEventListener("scroll", away, true);
    };
  }, []);

  const onKey = (e: ReactKeyboardEvent) => {
    const buttons = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>("button:not([disabled])") ?? []);
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const go = (n: number) => { e.preventDefault(); buttons[(n + buttons.length) % buttons.length]?.focus(); };
    switch (e.key) {
      case "ArrowDown": go(i + 1); break;
      case "ArrowUp": go(i - 1); break;
      case "Home": go(0); break;
      case "End": go(buttons.length - 1); break;
      case "Escape": e.preventDefault(); e.stopPropagation(); close.current(true); break;
      // Tab / Shift+Tab: focus goes back to the row first and the key is NOT cancelled, so the browser
      // moves on from there to the next / previous control in one press (QA P2: it needed two).
      case "Tab": close.current(true); break;
    }
  };

  // Rendered into <body> so no stacking context of the page can put it under the top or bottom bar.
  return createPortal(
    <div className="row-menu" role="menu" aria-label={label} ref={ref} style={pos} onKeyDown={onKey}
      onContextMenu={(e) => e.preventDefault()} data-testid="row-menu">
      {items.map((it) => (
        <button key={it.key} type="button" role="menuitem" tabIndex={-1} disabled={it.disabled}
          className={`row-menu-item${it.danger ? " danger" : ""}`} onClick={() => it.run()}>
          {it.label}
        </button>
      ))}
    </div>,
    document.body,
  );
}
