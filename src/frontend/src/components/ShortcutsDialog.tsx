import { useRef } from "react";
import { useI18n, type MessageKey } from "../i18n";
import { useDialog } from "./useDialog";

/** True on Apple keyboards, where the palette shortcut is ⌘K instead of Ctrl K. */
export const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform ?? "");

/**
 * Keyboard shortcuts (opened with "?", from the command palette or from Settings). Lists only shortcuts
 * that exist; the single-key ones are handled in App and never fire while typing or with a window open.
 */
export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  const rows: [string[], MessageKey][] = [
    [isMac() ? ["⌘", "K"] : ["Ctrl", "K"], "shortcuts.palette"],
    [isMac() ? ["⌘", "P"] : ["Ctrl", "P"], "print.open"],
    [["?"], "shortcuts.help"],
    [["N"], "shortcuts.add"],
    [["1", "2", "3", "4"], "shortcuts.pages"],
    [["/"], "shortcuts.search"],
    [["J"], "shortcuts.next"],
    [["K"], "shortcuts.prev"],
    [["Enter"], "shortcuts.open2"],
    [["Shift", "F10"], "shortcuts.menu"],
    [["Esc"], "shortcuts.close"],
  ];
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal narrow shortcuts" role="dialog" aria-modal="true" aria-labelledby="sc-title" aria-describedby="sc-hint" ref={ref}>
        <h2 id="sc-title">{t("shortcuts.title")}</h2>
        <p className="help" id="sc-hint">{t("shortcuts.hint")}</p>
        <dl className="sc-list">
          {rows.map(([keys, label]) => (
            <div className="sc-row" key={label}>
              <dt>{keys.map((k, i) => <kbd key={i}>{k}</kbd>)}</dt>
              <dd>{t(label)}</dd>
            </div>
          ))}
        </dl>
        <div className="modal-actions">
          <button type="button" className="btn primary" onClick={onClose} autoFocus>{t("action.close")}</button>
        </div>
      </div>
    </div>
  );
}
