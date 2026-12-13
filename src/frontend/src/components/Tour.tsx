import { useRef, useState } from "react";
import { useI18n } from "../i18n";
import { useDialog } from "./useDialog";

const KEY = "sts.tour";

/** Set right after a new account is registered, so the tour opens once on the first visit. */
export function markTourPending() {
  try { localStorage.setItem(KEY, "pending"); } catch { /* storage blocked: no tour */ }
}

/** True once: reads and clears the flag. */
export function takeTourPending() {
  try {
    if (localStorage.getItem(KEY) !== "pending") return false;
    localStorage.setItem(KEY, "done");
    return true;
  } catch { return false; }
}

const STEPS = ["pages", "add", "palette", "save"] as const;
const ICON: Record<(typeof STEPS)[number], string> = {
  pages: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  add: "M12 5v14M5 12h14",
  palette: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3",
  save: "M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
};

/** First-visit tour (UI refresh, item 9): four short steps, skippable, can be replayed from the palette. */
export function Tour({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  const [i, setI] = useState(0);
  const step = STEPS[i]!;
  const last = i === STEPS.length - 1;
  return (
    <div className="overlay">
      <div className="modal tour" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body" ref={ref}>
        <div className="tour-art" aria-hidden="true">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[step]} /></svg>
        </div>
        <p className="tour-count">{t("tour.count", { n: i + 1, total: STEPS.length })}</p>
        <h2 id="tour-title">{t(`tour.${step}.title`)}</h2>
        <p id="tour-body">{t(`tour.${step}.body`)}</p>
        <div className="tour-dots" aria-hidden="true">{STEPS.map((s, k) => <span key={s} className={k === i ? "on" : undefined} />)}</div>
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>{t("tour.skip")}</button>
          {i > 0 && <button type="button" className="btn ghost" onClick={() => setI(i - 1)}>{t("tour.back")}</button>}
          <button type="button" className="btn primary" autoFocus onClick={() => (last ? onClose() : setI(i + 1))}>{t(last ? "tour.done" : "tour.next")}</button>
        </div>
      </div>
    </div>
  );
}
