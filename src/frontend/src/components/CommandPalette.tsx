import { useMemo, useRef, useState, type ReactNode } from "react";
import { useI18n } from "../i18n";
import { useDialog } from "./useDialog";

export interface Command {
  id: string;
  label: string;
  /** Group heading, e.g. "Go to", "Actions", "Subscriptions". */
  group: string;
  /** Extra words that also match (e.g. the Turkish and English names of a page). */
  keywords?: string;
  hint?: string;
  icon?: ReactNode;
  run: () => void;
}

const fold = (s: string, locale: string) => s.toLocaleLowerCase(locale).normalize("NFD").replace(/\p{Diacritic}/gu, "");

/**
 * UI refresh, item 3: command palette (Ctrl+K / ⌘K). One input that searches pages, actions and the
 * user's subscriptions. Keyboard: arrows move, Enter runs, Escape closes. ARIA combobox + listbox pattern;
 * the dialog behaviour (focus trap, Escape, focus return) is the shared useDialog hook.
 */
export function CommandPalette({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const { t, locale } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const shown = useMemo(() => {
    const needle = fold(q.trim(), locale);
    return needle ? commands.filter((c) => fold(`${c.label} ${c.keywords ?? ""} ${c.group}`, locale).includes(needle)) : commands;
  }, [q, commands, locale]);
  const at = Math.min(active, Math.max(shown.length - 1, 0));
  const run = (c: Command | undefined) => { if (!c) return; onClose(); c.run(); };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((at + 1) % Math.max(shown.length, 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((at - 1 + shown.length) % Math.max(shown.length, 1)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(Math.max(shown.length - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); run(shown[at]); }
  };

  let lastGroup = "";
  return (
    <div className="overlay palette-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label={t("palette.title")} ref={ref}>
        <div className="palette-input">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-autocomplete="list"
            aria-activedescendant={shown[at] ? `cmd-${shown[at].id}` : undefined}
            aria-label={t("palette.title")}
            placeholder={t("palette.placeholder")}
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            onKeyDown={onKey}
          />
          <kbd aria-hidden="true">Esc</kbd>
        </div>
        <ul className="palette-list" id="palette-list" role="listbox" aria-label={t("palette.results")}>
          {shown.length === 0 && <li className="palette-empty" role="presentation">{t("palette.empty")}</li>}
          {shown.map((c, i) => {
            const head = c.group !== lastGroup ? c.group : null;
            lastGroup = c.group;
            return (
              <li key={c.id} role="presentation">
                {head && <div className="palette-group" aria-hidden="true">{head}</div>}
                <div id={`cmd-${c.id}`} role="option" aria-selected={i === at} className="palette-item"
                  onMouseMove={() => setActive(i)} onClick={() => run(c)}>
                  <span className="palette-ico" aria-hidden="true">{c.icon}</span>
                  <span className="palette-label">{c.label}</span>
                  {c.hint && <span className="palette-hint-text">{c.hint}</span>}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="palette-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> {t("palette.move")}</span><span><kbd>↵</kbd> {t("palette.run")}</span></div>
      </div>
    </div>
  );
}
