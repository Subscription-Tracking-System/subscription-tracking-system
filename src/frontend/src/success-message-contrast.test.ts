// #161 (Pelin, P2): the success message (`.ok-text`, e.g. "A test notification was sent") measured 4.24:1 on the
// mobile dialog surface (#E2E2E7) with #047857. WCAG 2.2 AA 1.4.3 needs at least 4.5:1 for this 13.5 px text.
// The colours are read from styles.css, so a later change that lowers the contrast fails here.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Tests run from src/frontend (as in CI and `npm test`).
const css = readFileSync("src/styles.css", "utf8");

const hex = (re: RegExp, what: string) => {
  const m = re.exec(css);
  if (!m) throw new Error(`${what} not found in styles.css`);
  return m[1]!;
};

/** WCAG relative luminance and contrast ratio. */
const luminance = (colour: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(colour.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

describe("#161: success message contrast (WCAG AA, 4.5:1)", () => {
  const light = hex(/\n\.ok-text\{color:(#[0-9A-Fa-f]{6})/, "light .ok-text colour");
  const darkGreen = hex(/:root\[data-theme="dark"\]\{[^}]*--green-700:(#[0-9A-Fa-f]{6})/, "dark --green-700");

  it.each([
    ["dialog surface", "#FFFFFF"],
    ["page background", "#F3F4FF"],
    ["mobile dialog surface measured by axe", "#E2E2E7"],
    ["darkest glass pixel rendered behind the message on a phone (Chromium, Pixel 5)", "#CBCAD3"],
  ])("light theme on the %s (%s)", (_where, surface) => {
    expect(contrast(light, surface)).toBeGreaterThanOrEqual(4.5);
  });

  it("the previous colour really was below AA on the mobile surface (the measured defect)", () => {
    expect(contrast("#047857", "#E2E2E7")).toBeLessThan(4.5);
    expect(contrast("#047857", "#CBCAD3")).toBeLessThan(4.5);
  });

  it("the dark theme keeps its own green and stays readable", () => {
    expect(css).toMatch(/:root\[data-theme="dark"\] \.ok-text\{color:var\(--green-700\)\}/);
    for (const surface of ["#17162B", "#0E0D1C"]) expect(contrast(darkGreen, surface)).toBeGreaterThanOrEqual(4.5);
  });
});
