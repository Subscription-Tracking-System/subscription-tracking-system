import { useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";

/**
 * Sliding selection pill (iOS segmented control feel). Measures the pressed button inside `group`
 * and returns the style for an aria-hidden thumb behind it; the buttons, their names and
 * aria-pressed stay exactly as they were. Re-measures on resize and whenever `key` changes.
 */
export function useThumb(group: RefObject<HTMLElement | null>, key: unknown): CSSProperties | null {
  const [style, setStyle] = useState<CSSProperties | null>(null);
  useLayoutEffect(() => {
    const g = group.current;
    if (!g) return;
    const place = () => {
      const on = [...g.children].find((c): c is HTMLElement => c instanceof HTMLElement && c.getAttribute("aria-pressed") === "true");
      if (!on || on.offsetWidth === 0) { setStyle(null); return; }
      setStyle({ transform: `translate(${on.offsetLeft}px, ${on.offsetTop}px)`, width: on.offsetWidth, height: on.offsetHeight });
    };
    place();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(place) : null;
    ro?.observe(g);
    return () => ro?.disconnect();
  }, [group, key]);
  return style;
}
