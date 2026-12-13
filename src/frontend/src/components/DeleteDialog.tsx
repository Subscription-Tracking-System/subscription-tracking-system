import { useRef } from "react";
import type { Subscription } from "../api/types";
import { useI18n } from "../i18n";
import { useDialog } from "./useDialog";

interface Props { sub: Subscription; busy?: boolean; onKeep: () => void; onMarkCancelled: () => void; onDelete: () => void }

/** US-05: DELETE is permanent; offer CANCELLED (PATCH) as the history-preserving alternative. */
export function DeleteDialog({ sub, busy = false, onKeep, onMarkCancelled, onDelete }: Props) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onKeep);
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onKeep(); }}>
      <div ref={ref} className="modal" role="alertdialog" aria-modal="true" aria-labelledby="dt" aria-describedby="db" aria-busy={busy}>
        <h2 id="dt">{t("delete.title")}</h2>
        <p className="body" id="db">{t("delete.body", { name: sub.name })}</p>
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onKeep} autoFocus>{t("delete.keep")}</button>
          {sub.status !== "CANCELLED" && <button type="button" className="btn ghost" disabled={busy} onClick={onMarkCancelled}>{t("action.markCancelled")}</button>}
          <button type="button" className="btn danger-solid" disabled={busy} onClick={onDelete}>{t("delete.confirm")}</button>
        </div>
      </div>
    </div>
  );
}
