// #193 (Pelin, P2): at 320 CSS px (a small phone, or 1280 x 960 at 400% zoom) the signed-in header controls did not
// fit on one row; the phone rule kept them on one row (`flex-wrap:nowrap`), so the page was 360 px wide and Sign out
// sat at x=322-360, off screen (WCAG 2.2 SC 1.4.10 Reflow). The phone rules now let the controls wrap.
// jsdom has no layout, so this test reads the rules from styles.css; the real-browser check at 320 x 800 and
// 320 x 240 is in e2e/smoke_test.py ("#193 ...").
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Tests run from src/frontend (as in CI and `npm test`).
const css = readFileSync("src/styles.css", "utf8");

/** Bodies of all `@media (max-width:620px){ ... }` blocks (the phone layout), with nested braces. */
function phoneBlocks(source: string): string[] {
  const blocks: string[] = [];
  const re = /@media \(max-width:620px\)\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source))) {
    let depth = 1;
    let i = m.index + m[0].length;
    const start = i;
    while (i < source.length && depth > 0) {
      if (source[i] === "{") depth++;
      else if (source[i] === "}") depth--;
      i++;
    }
    blocks.push(source.slice(start, i - 1));
  }
  return blocks;
}

/** Declarations of every `.controls{...}` rule (exact selector) inside the given CSS. */
const controlsRules = (block: string) => [...block.matchAll(/(?:^|[\s}])\.controls\{([^}]*)\}/g)].map((r) => r[1]!);

describe("#193: the signed-in header reflows on narrow screens", () => {
  const rules = phoneBlocks(css).flatMap(controlsRules);

  it("the phone layout has header control rules", () => {
    expect(rules.length).toBeGreaterThan(0);
  });

  it("no phone rule keeps the header controls on one row", () => {
    for (const r of rules) expect(r).not.toMatch(/flex-wrap:\s*nowrap/);
    expect(rules.some((r) => /flex-wrap:\s*wrap/.test(r))).toBe(true);
  });

  it("the controls span the header width, so a wrapped row starts at the left edge in reading order", () => {
    expect(rules.some((r) => /width:\s*100%/.test(r))).toBe(true);
  });

  it("the minimum gap between controls is small enough for one row at 360 px (4 controls of 38 px, language 88, currency 66)", () => {
    // Content width at 360 px is 360 - 2 x 14 px padding = 332 px; 6 items need 306 px plus 5 gaps.
    const last = rules[rules.length - 1]!;
    const gap = /gap:\s*(\d+)px(?:\s+(\d+)px)?/.exec(last);
    expect(gap).not.toBeNull();
    const column = Number(gap![2] ?? gap![1]);
    expect(306 + 5 * column).toBeLessThanOrEqual(332);
  });
});

describe("#193: hidden tables do not widen the page", () => {
  // A table ignores width:1px and grows to its content, so `.sr-only` on the <table> itself made the page wider
  // than 320 px with a wide fallback font (E2E smoke on Ubuntu, no Inter). Hide a wrapper instead.
  it("no component puts .sr-only on a <table>", () => {
    const files = readdirSync("src/components").filter((f) => f.endsWith(".tsx") && !f.includes(".test."));
    const offenders = files.filter((f) => /<table[^>]*className="[^"]*\bsr-only\b/.test(readFileSync(`src/components/${f}`, "utf8")));
    expect(offenders).toEqual([]);
  });
});
