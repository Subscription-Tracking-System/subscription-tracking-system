import type { Category } from "../api/types";
import { CATALOG, badgeText, baseName, initials } from "../lib/catalog";

/**
 * UI refresh, item 8: initials badge for a subscription. A service from the one-click catalog keeps its
 * display colour (SRS v0.6 US-14); any other name gets its category colour. No logos (no trademark use).
 * Text colour is picked for WCAG AA contrast (badgeText, tested in catalog.test.ts).
 */
export const CATEGORY_HEX: Record<Category, string> = {
  VIDEO: "#E11D48", MUSIC: "#059669", GAMING: "#7C3AED", SOFTWARE: "#2563EB", CLOUD: "#0E7490",
  NEWS: "#A16207", EDUCATION: "#A21CAF", FITNESS: "#C2410C", OTHER: "#475569",
};

const fold = (s: string) => s.trim().toLocaleLowerCase("en-US").normalize("NFD").replace(/\p{Diacritic}/gu, "");

export function badgeColor(name: string, category: Category): string {
  const hit = CATALOG.find((c) => fold(c.name) === fold(baseName(name))); // "Netflix (sample)" keeps Netflix's colour
  return hit?.color ?? CATEGORY_HEX[category];
}

export function Avatar({ name, category, size = 36 }: { name: string; category: Category; size?: number }) {
  const bg = badgeColor(name, category);
  return (
    <span className="avatar" aria-hidden="true" style={{ width: size, height: size, background: bg, color: badgeText(bg), fontSize: Math.round(size * 0.38) }}>
      {initials(name)}
    </span>
  );
}
