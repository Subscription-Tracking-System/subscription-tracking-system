import { invalidCurrency, invalidInput } from "../errors.js";
import {
  BILLING_CYCLES,
  CURRENCIES,
  STATUSES,
  type BillingCycle,
  type Currency,
  type NewSubscription,
  type SubscriptionStatus,
  type UpdateSubscription,
} from "../types.js";

/** Request Validator (architecture.md, C4 level 3): request rules of api/openapi.yaml v0.4.0. */
const FIELDS = ["name", "price", "currency", "billingCycle", "renewalDate", "status"] as const;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export const parseCurrency = (v: unknown): Currency => {
  if (typeof v !== "string") throw invalidInput("body");
  if (!(CURRENCIES as readonly string[]).includes(v)) throw invalidCurrency();
  return v as Currency;
};
const parseName = (v: unknown): string => {
  if (typeof v !== "string" || v.trim().length === 0) throw invalidInput("name");
  return v.trim();
};
const parsePrice = (v: unknown): number => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0) throw invalidInput("price");
  return v;
};
const parseCycle = (v: unknown): BillingCycle => {
  if (typeof v !== "string" || !(BILLING_CYCLES as readonly string[]).includes(v)) throw invalidInput("billingCycle");
  return v as BillingCycle;
};
const parseDate = (v: unknown): string => {
  if (typeof v !== "string" || !DATE_TIME.test(v) || Number.isNaN(Date.parse(v))) throw invalidInput("renewalDate");
  return v;
};
export const parseStatus = (v: unknown): SubscriptionStatus => {
  if (typeof v !== "string" || !(STATUSES as readonly string[]).includes(v)) throw invalidInput("status");
  return v as SubscriptionStatus;
};

function assertKnownFields(body: Record<string, unknown>, allowed: readonly string[]) {
  for (const key of Object.keys(body)) if (!allowed.includes(key)) throw invalidInput("unknownField");
}

export function parseNewSubscription(body: unknown): NewSubscription {
  if (!isObject(body)) throw invalidInput("body");
  assertKnownFields(body, FIELDS.slice(0, 5));
  for (const key of FIELDS.slice(0, 5)) if (!(key in body)) throw invalidInput("body");
  return {
    name: parseName(body.name),
    price: parsePrice(body.price),
    currency: parseCurrency(body.currency),
    billingCycle: parseCycle(body.billingCycle),
    renewalDate: parseDate(body.renewalDate),
  };
}

export function parseUpdate(body: unknown): UpdateSubscription {
  if (!isObject(body)) throw invalidInput("body");
  assertKnownFields(body, FIELDS);
  if (Object.keys(body).length === 0) throw invalidInput("emptyUpdate");
  const out: UpdateSubscription = {};
  if ("name" in body) out.name = parseName(body.name);
  if ("price" in body) out.price = parsePrice(body.price);
  if ("currency" in body) out.currency = parseCurrency(body.currency);
  if ("billingCycle" in body) out.billingCycle = parseCycle(body.billingCycle);
  if ("renewalDate" in body) out.renewalDate = parseDate(body.renewalDate);
  if ("status" in body) out.status = parseStatus(body.status);
  return out;
}

/** `baseCurrency` query parameter of getDashboardSummary: optional, TRY by default (FR-09, BR-02). */
export function parseBaseCurrency(v: unknown): Currency {
  if (v === undefined) return "TRY";
  if (typeof v !== "string" || !(CURRENCIES as readonly string[]).includes(v)) throw invalidCurrency();
  return v as Currency;
}
