import { describe, expect, it } from "vitest";
import { CATALOG, badgeText, contrast, searchCatalog } from "./catalog";

// SRS v0.6, US-14: every predefined service has a name, display colour, category, currency and billing cycle.
describe("service catalog (US-14)", () => {
  it("gives every service a name, display colour, category, currency and billing cycle", () => {
    expect(CATALOG.length).toBeGreaterThan(0);
    for (const s of CATALOG) {
      expect(s.name.trim()).not.toBe("");
      expect(s.color).toMatch(/^#[0-9A-F]{6}$/);
      expect(["VIDEO", "MUSIC", "GAMING", "SOFTWARE", "CLOUD", "NEWS", "EDUCATION", "FITNESS", "OTHER"]).toContain(s.category);
      expect(["TRY", "USD", "EUR"]).toContain(s.currency);
      expect(["MONTHLY", "YEARLY"]).toContain(s.cycle);
    }
    expect(new Set(CATALOG.map((s) => s.name)).size).toBe(CATALOG.length);
  });

  it("stores no prices or dates, so the user enters them", () => {
    for (const s of CATALOG) expect(Object.keys(s).sort()).toEqual(["category", "color", "currency", "cycle", "name"]);
  });

  it("keeps the badge text readable on every display colour (WCAG AA, 4.5:1)", () => {
    for (const s of CATALOG) expect(contrast(s.color, badgeText(s.color)), s.name).toBeGreaterThanOrEqual(4.5);
  });

  it("computes WCAG contrast ratios", () => {
    expect(contrast("#FFFFFF", "#000000")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#777777")).toBeCloseTo(1, 5);
  });

  it("searches case- and accent-insensitively", () => {
    expect(searchCatalog("spot", "en-US").map((s) => s.name)).toEqual(["Spotify"]);
    expect(searchCatalog("İCLOUD", "tr-TR").map((s) => s.name)).toEqual(["iCloud+"]);
  });
});

describe("initials and base name (PR D: names with a note in brackets)", () => {
  it("ignores a trailing note and non-letters", async () => {
    const { initials, baseName } = await import("./catalog");
    expect(initials("YouTube Premium")).toBe("YP");
    expect(initials("Netflix (sample)")).toBe("N");
    expect(initials("iCloud+ (örnek)")).toBe("I");
    expect(initials("(sample)")).toBe("S");
    expect(initials("  ")).toBe("?");
    expect(baseName("Netflix (family plan)")).toBe("Netflix");
    expect(baseName("(only)")).toBe("(only)");
  });
});
