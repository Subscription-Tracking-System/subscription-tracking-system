import Decimal from "decimal.js";
import type { Currency } from "../types.js";

/**
 * A rate as an exact fraction: one unit of `from` is worth numerator / denominator units of `to`.
 * Keeping the fraction (instead of a pre-divided decimal such as 1/56 = 0.017857…) lets the Dashboard
 * Service divide only once, at the very end, so half-up rounding is exact at the .xx5 boundary
 * (NFR-REL-01).
 */
export interface Rate {
  readonly numerator: Decimal;
  readonly denominator: Decimal;
}

/**
 * Exchange Rate Provider (architecture.md, C4 level 3 and class diagram; NFR-MNT-05). The Dashboard
 * Service depends on this interface only, so the fixed-rate stub can be replaced by a live service.
 */
export interface ExchangeRateProvider {
  /** Identifier of the rate set, e.g. "sprint-1-fixed-v2". */
  readonly id: string;
  rate(from: Currency, to: Currency): Rate;
}

/** TRY per one unit, fixture sprint-1-fixed-v2. Test data, NOT market rates (FR-10, BR-08). */
export const SPRINT_1_FIXED_V2: Readonly<Record<Currency, number>> = { TRY: 1, USD: 50, EUR: 56 };

/** rate(from, to) = tryPerUnit[from] / tryPerUnit[to] (note on ExchangeRateProvider in the class diagram). */
export class FixedRateProvider implements ExchangeRateProvider {
  constructor(
    private readonly tryPerUnit: Readonly<Record<Currency, number>> = SPRINT_1_FIXED_V2,
    readonly id = "sprint-1-fixed-v2",
  ) {
    for (const [currency, value] of Object.entries(tryPerUnit)) {
      if (!Number.isFinite(value) || value <= 0) throw new Error(`Invalid rate for ${currency}: ${value}`);
    }
  }

  rate(from: Currency, to: Currency): Rate {
    if (from === to) return { numerator: new Decimal(1), denominator: new Decimal(1) };
    return { numerator: new Decimal(this.tryPerUnit[from]), denominator: new Decimal(this.tryPerUnit[to]) };
  }
}
