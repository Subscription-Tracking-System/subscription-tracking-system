// Mirrors components.schemas in api/openapi.yaml v0.4.0 (generate with openapi-typescript once the contract is stable).
export type Currency = "TRY" | "USD" | "EUR";
export type BillingCycle = "MONTHLY" | "YEARLY";
export type SubscriptionStatus = "ACTIVE" | "PAUSED" | "CANCELLED";
export type Locale = "tr-TR" | "en-US";

export const CURRENCIES: readonly Currency[] = ["TRY", "USD", "EUR"];
export const BILLING_CYCLES: readonly BillingCycle[] = ["MONTHLY", "YEARLY"];
export const STATUSES: readonly SubscriptionStatus[] = ["ACTIVE", "PAUSED", "CANCELLED"];

export interface Subscription {
  id: string;
  name: string;
  price: number;
  currency: Currency;
  billingCycle: BillingCycle;
  renewalDate: string;
  status: SubscriptionStatus;
}
export type NewSubscription = Omit<Subscription, "id" | "status">;
export type UpdateSubscription = Partial<Omit<Subscription, "id">>;

export interface DashboardSummary {
  totalMonthlyExpense: number;
  baseCurrency: Currency;
  activeSubscriptionsCount: number;
}

/** RFC 9457 problem details; `code` is stable, `title`/`detail` are localized by the API. */
export interface Problem {
  type: string;
  title: string;
  status: 400 | 401 | 404 | 409 | number;
  code: string;
  detail?: string;
}
