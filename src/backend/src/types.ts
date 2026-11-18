export const CURRENCIES = ["TRY", "USD", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const BILLING_CYCLES = ["MONTHLY", "YEARLY"] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];
export const STATUSES = ["ACTIVE", "PAUSED", "CANCELLED"] as const;
export type SubscriptionStatus = (typeof STATUSES)[number];
export const LOCALES = ["tr-TR", "en-US"] as const;
export type Locale = (typeof LOCALES)[number];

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
