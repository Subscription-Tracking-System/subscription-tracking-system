import type { Subscription } from "../api/types";
import { useI18n } from "../i18n";
import { useEscape } from "./useEscape";

interface Props { sub: Subscription; onKeep: () => void; onMarkCancelled: () => void; onDelete: () => void }

/** US-05: DELETE is permanent; offer CANCELLED (PATCH) as the history-preserving alternative. */
export function DeleteDialog({ sub, onKeep, onMarkCancelled, onDelete }: Props) {
  const { t } = useI18n();
  useEscape(onKeep);
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onKeep(); }}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="dt" aria-describedby="db">
        <h2 id="dt">{t("delete.title")}</h2>
        <p className="body" id="db">{t("delete.body", { name: sub.name })}</p>
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onKeep} autoFocus>{t("delete.keep")}</button>
          {sub.status !== "CANCELLED" && <button type="button" className="btn ghost" onClick={onMarkCancelled}>{t("action.markCancelled")}</button>}
          <button type="button" className="btn danger-solid" onClick={onDelete}>{t("delete.confirm")}</button>
        </div>
      </div>
    </div>
  );
}
