import { useEffect, useRef, useState } from "react";

/** True when the browser can animate and the user has not asked for less motion. */
export function canAnimate(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function" || typeof requestAnimationFrame !== "function") return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Count-up for a figure (UI refresh, items 19–20). Returns the in-between value while it runs and null
 * when the real value should be shown. It runs on mount and whenever `trigger` changes (e.g. the
 * month/year switch), not when the data itself changes, so figures after an edit appear at once.
 * The in-between values are decoration only: callers draw them in an aria-hidden layer and keep the
 * API value in the DOM the whole time.
 */
export function useCountUp(target: number, trigger: unknown, duration = 650): number | null {
  const [shown, setShown] = useState<number | null>(null);
  const last = useRef<{ trigger: unknown; value: number } | null>(null);
  useEffect(() => {
    const prev = last.current;
    last.current = { trigger, value: target };
    if (prev && prev.trigger === trigger) { setShown(null); return; }
    const from = prev ? prev.value : 0;
    if (!canAnimate() || from === target) { setShown(null); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - k, 3);
      if (k < 1) { setShown(from + (target - from) * eased); raf = requestAnimationFrame(step); } else setShown(null);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, trigger, duration]);
  return shown;
}
