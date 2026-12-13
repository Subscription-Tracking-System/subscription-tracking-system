import { describe, expect, it } from "vitest";
import { formatMoney, parsePrice, toRenewalDate } from "./money";

const norm = (s: string) => s.replace(/ /g, " ");

// Examples from docs/sprint-1/integration-handoff.md
describe("formatMoney", () => {
  it("tr-TR + TRY", () => expect(norm(formatMoney(1250, "tr-TR", "TRY"))).toBe("₺1.250,00"));
  it("en-US + USD", () => expect(formatMoney(9.99, "en-US", "USD")).toBe("$9.99"));
  it("tr-TR + USD", () => expect(norm(formatMoney(9.99, "tr-TR", "USD"))).toBe("$9,99"));
  it("en-US + TRY", () => expect(norm(formatMoney(1250, "en-US", "TRY"))).toBe("TRY 1,250.00"));
});

describe("toRenewalDate", () => {
  it("adds an explicit UTC offset", () => expect(toRenewalDate("2026-12-01")).toBe("2026-12-01T00:00:00Z"));
});

describe("parsePrice", () => {
  it.each([
    ["9.99", 9.99],
    ["9,99", 9.99],
    [" 15 ", 15],
    ["0", 0],
    ["1200", 1200],
  ])("accepts %j", (input, expected) => expect(parsePrice(input)).toBe(expected));

  it.each(["", "   ", "-5", "1e3", "1.234,50", "1,234.50", "abc", "9.", ".5", "Infinity", "NaN", "0x10"])(
    "rejects %j",
    (input) => expect(parsePrice(input)).toBeNull(),
  );
});
