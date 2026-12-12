import Decimal from "decimal.js";
import type { ExchangeRateProvider } from "../rates/exchange-rate-provider.js";
import type { Currency } from "../types.js";

/** Enough digits that sums and products of prices, rates and counts stay exact. */
export const Exact = Decimal.clone({ precision: 200, rounding: Decimal.ROUND_HALF_UP });
export type ExactNumber = InstanceType<typeof Exact>;
const exact = (d: Decimal | number | string) => new Exact(d.toString());

/**
 * A sum of exact fractions (NFR-REL-01). Terms are grouped by denominator and divided only once in
 * value(), so a total that is exactly a half cent is rounded the right way.
 */
export class FractionSum {
  private readonly byDenominator = new Map<string, ExactNumber>();

  add(numerator: ExactNumber, denominator: ExactNumber): this {
    const key = denominator.toString();
    this.byDenominator.set(key, (this.byDenominator.get(key) ?? new Exact(0)).plus(numerator));
    return this;
  }

  addAll(other: FractionSum): this {
    for (const [d, n] of other.byDenominator) this.add(n, new Exact(d));
    return this;
  }

  /** a/b + c/d = (a·d + c·b) / (b·d); there are at most a handful of distinct denominators. */
  value(): ExactNumber {
    let num = new Exact(0);
    let den = new Exact(1);
    for (const [d, n] of this.byDenominator) {
      const dd = new Exact(d);
      num = num.mul(dd).plus(n.mul(den));
      den = den.mul(dd);
    }
    return num.div(den);
  }
}

/** price / divisor converted from `from` to `to`, as an exact fraction (divisor 12 = yearly price per month). */
export function convertFraction(price: number, from: Currency, to: Currency, rates: ExchangeRateProvider, divisor = 1) {
  const r = rates.rate(from, to);
  return { numerator: new Exact(price).mul(exact(r.numerator)), denominator: exact(r.denominator).mul(divisor) };
}

/** Final rounding rule of the project: 2 decimals, half up. */
export const round2 = (x: Decimal | ExactNumber): number => x.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber();
