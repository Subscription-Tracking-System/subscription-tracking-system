import { useState } from "react";
import { useI18n } from "../i18n";
import { badgeText, initials, searchCatalog, type CatalogService } from "../lib/catalog";

/** Feature 8: search popular services and pick one to fill in the form (add mode only). */
export function ServicePicker({ onPick }: { onPick: (s: CatalogService) => void }) {
  const { t, locale } = useI18n();
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const found = searchCatalog(q, locale).slice(0, 12);
  return (
    <fieldset className="picker">
      <legend className="f">{t("catalog.title")}</legend>
      <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("catalog.search")} aria-label={t("catalog.search")} />
      <div className="picker-grid">
        {found.map((s) => (
          <button type="button" key={s.name} className="svc" aria-pressed={picked === s.name} onClick={() => { setPicked(s.name); onPick(s); }}>
            <span className="svc-logo" style={{ background: s.color, color: badgeText(s.color) }} aria-hidden="true">{initials(s.name)}</span>
            <span className="svc-name">{s.name}</span>
          </button>
        ))}
      </div>
      {found.length === 0 && <p className="help">{t("catalog.empty")}</p>}
      <p className="help" aria-live="polite">{picked ? t("catalog.picked", { name: picked }) : t("catalog.hint")}</p>
    </fieldset>
  );
}
