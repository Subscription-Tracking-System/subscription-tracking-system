import { invalidCurrency, invalidInput, invalidResetToken } from "../errors.js";
import {
  BILLING_CYCLES,
  CATEGORIES,
  CURRENCIES,
  STATUSES,
  type BillingCycle,
  type Budget,
  REMINDER_DAYS,
  type NotificationSettings,
  type ReminderDay,
  type Category,
  type Currency,
  type NewSubscription,
  type SubscriptionStatus,
  type UpdateSubscription,
} from "../types.js";

/** Request Validator (architecture.md, C4 level 3): request rules of api/openapi.yaml v0.4.0. */
const REQUIRED = ["name", "price", "currency", "billingCycle", "renewalDate"] as const;
const OPTIONAL = ["category", "trialEndsAt"] as const;
const UPDATABLE = [...REQUIRED, "status", ...OPTIONAL] as const;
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
const isDateTime = (v: unknown): v is string => typeof v === "string" && DATE_TIME.test(v) && !Number.isNaN(Date.parse(v));
const parseDate = (v: unknown): string => {
  if (!isDateTime(v)) throw invalidInput("renewalDate");
  return v;
};
const parseTrialEnd = (v: unknown): string => {
  if (!isDateTime(v)) throw invalidInput("trialEndsAt");
  return v;
};
const parseCategory = (v: unknown): Category => {
  if (typeof v !== "string" || !(CATEGORIES as readonly string[]).includes(v)) throw invalidInput("category");
  return v as Category;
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
  assertKnownFields(body, [...REQUIRED, ...OPTIONAL]);
  for (const key of REQUIRED) if (!(key in body)) throw invalidInput("body");
  const out: NewSubscription = {
    name: parseName(body.name),
    price: parsePrice(body.price),
    currency: parseCurrency(body.currency),
    billingCycle: parseCycle(body.billingCycle),
    renewalDate: parseDate(body.renewalDate),
    category: "category" in body ? parseCategory(body.category) : "OTHER",
  };
  if ("trialEndsAt" in body && body.trialEndsAt !== null) out.trialEndsAt = parseTrialEnd(body.trialEndsAt);
  return out;
}

export function parseUpdate(body: unknown): UpdateSubscription {
  if (!isObject(body)) throw invalidInput("body");
  assertKnownFields(body, UPDATABLE);
  if (Object.keys(body).length === 0) throw invalidInput("emptyUpdate");
  const out: UpdateSubscription = {};
  if ("name" in body) out.name = parseName(body.name);
  if ("price" in body) out.price = parsePrice(body.price);
  if ("currency" in body) out.currency = parseCurrency(body.currency);
  if ("billingCycle" in body) out.billingCycle = parseCycle(body.billingCycle);
  if ("renewalDate" in body) out.renewalDate = parseDate(body.renewalDate);
  if ("status" in body) out.status = parseStatus(body.status);
  if ("category" in body) out.category = parseCategory(body.category);
  if ("trialEndsAt" in body) out.trialEndsAt = body.trialEndsAt === null ? null : parseTrialEnd(body.trialEndsAt);
  return out;
}

/** PUT /budget body: { amount > 0, currency }. */
export function parseBudget(body: unknown): Budget {
  if (!isObject(body)) throw invalidInput("body");
  assertKnownFields(body, ["amount", "currency"]);
  if (!("amount" in body) || !("currency" in body)) throw invalidInput("body");
  const amount = body.amount;
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) throw invalidInput("budgetAmount");
  return { amount, currency: parseCurrency(body.currency) };
}

/** `months` query parameter of getForecast: whole number 1..24, default 12. */
export function parseMonths(v: unknown): number {
  if (v === undefined) return 12;
  if (typeof v !== "string" || !/^\d{1,2}$/.test(v)) throw invalidInput("months");
  const n = Number(v);
  if (n < 1 || n > 24) throw invalidInput("months");
  return n;
}

/** POST /dashboard/simulation body: { baseCurrency?, excludeIds: string[] }. */
export function parseSimulation(body: unknown): { baseCurrency: Currency; excludeIds: string[] } {
  if (!isObject(body)) throw invalidInput("body");
  assertKnownFields(body, ["baseCurrency", "excludeIds"]);
  const ids = body.excludeIds;
  if (!Array.isArray(ids) || ids.some((x) => typeof x !== "string" || x.length === 0)) throw invalidInput("excludeIds");
  return { baseCurrency: parseBaseCurrency(body.baseCurrency), excludeIds: [...new Set(ids as string[])] };
}

/** `baseCurrency` query parameter of getDashboardSummary: optional, TRY by default (FR-09, BR-02). */
export function parseBaseCurrency(v: unknown): Currency {
  if (v === undefined) return "TRY";
  if (typeof v !== "string" || !(CURRENCIES as readonly string[]).includes(v)) throw invalidCurrency();
  return v as Currency;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** PUT /notifications/settings body (#69): { email?, emailEnabled, daysBefore }. */
export function parseNotificationSettings(body: unknown): Omit<NotificationSettings, "locale"> {
  if (!isObject(body)) throw invalidInput("body");
  assertKnownFields(body, ["email", "emailEnabled", "daysBefore"]);
  const { emailEnabled, daysBefore } = body;
  if (typeof emailEnabled !== "boolean") throw invalidInput("notificationSettings");
  if (!Array.isArray(daysBefore) || daysBefore.length === 0 || daysBefore.some((d) => !(REMINDER_DAYS as readonly unknown[]).includes(d)) || new Set(daysBefore).size !== daysBefore.length) {
    throw invalidInput("notificationSettings");
  }
  let email: string | null = null;
  if (body.email !== undefined && body.email !== null) {
    if (typeof body.email !== "string" || body.email.trim().length > 254 || !EMAIL.test(body.email.trim())) throw invalidInput("notificationEmail");
    email = body.email.trim();
  }
  if (emailEnabled && !email) throw invalidInput("notificationEmail");
  return { email, emailEnabled, daysBefore: [...(daysBefore as ReminderDay[])].sort((a, b) => a - b) };
}

/** POST /auth/register and /auth/login body: { email, password }. */
export function parseCredentials(body: unknown): { email: string; password: string } {
  if (!isObject(body)) throw invalidInput("credentials");
  assertKnownFields(body, ["email", "password"]);
  const { email, password } = body;
  if (typeof email !== "string" || email.trim().length > 254 || !EMAIL.test(email.trim())) throw invalidInput("credentials");
  if (typeof password !== "string" || password.length < 8 || password.length > 128) throw invalidInput("credentials");
  return { email: email.trim(), password };
}

/** POST /auth/forgot-password: { email }. */
export function parseForgotPassword(body: unknown): { email: string } {
  if (!isObject(body)) throw invalidInput("email");
  assertKnownFields(body, ["email"]);
  const { email } = body;
  if (typeof email !== "string" || email.trim().length > 254 || !EMAIL.test(email.trim())) throw invalidInput("email");
  return { email: email.trim() };
}

/** POST /auth/reset-password: { token, password } (token from the e-mail link, new password 8 to 128). */
export function parseResetPassword(body: unknown): { token: string; password: string } {
  if (!isObject(body)) throw invalidInput("resetRequest");
  assertKnownFields(body, ["token", "password"]);
  const { token, password } = body;
  if (typeof token !== "string") throw invalidInput("resetRequest");
  if (typeof password !== "string" || password.length < 8 || password.length > 128) throw invalidInput("resetRequest");
  // A cut-off or altered link is a token that does not work, not a programming error.
  if (!/^[A-Za-z0-9_-]{20,200}$/.test(token)) throw invalidResetToken();
  return { token, password };
}
