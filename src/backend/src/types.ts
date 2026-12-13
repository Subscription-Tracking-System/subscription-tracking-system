export const CURRENCIES = ["TRY", "USD", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const BILLING_CYCLES = ["MONTHLY", "YEARLY"] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];
export const STATUSES = ["ACTIVE", "PAUSED", "CANCELLED"] as const;
export type SubscriptionStatus = (typeof STATUSES)[number];
export const LOCALES = ["tr-TR", "en-US"] as const;
export type Locale = (typeof LOCALES)[number];
/** Spending categories (contract v0.5.0). OTHER is the default when a client sends none. */
export const CATEGORIES = ["VIDEO", "MUSIC", "GAMING", "SOFTWARE", "CLOUD", "NEWS", "EDUCATION", "FITNESS", "OTHER"] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Subscription {
  id: string;
  name: string;
  price: number;
  currency: Currency;
  billingCycle: BillingCycle;
  renewalDate: string;
  status: SubscriptionStatus;
  category: Category;
  /** End of a free trial (date-time). Payments before this moment are free. Omitted when there is no trial. */
  trialEndsAt?: string;
}
export type NewSubscription = Omit<Subscription, "id" | "status">;
/** PATCH body: every field optional; trialEndsAt: null removes the trial. */
export type UpdateSubscription = Partial<Omit<Subscription, "id" | "trialEndsAt">> & { trialEndsAt?: string | null };

export interface CategoryTotal {
  category: Category;
  monthlyTotal: number;
  count: number;
}

/** Monthly spending limit set by the user (feature: budget alarm). */
export interface Budget {
  amount: number;
  currency: Currency;
}

export type BudgetState = "OK" | "WARNING" | "EXCEEDED";
/** The budget compared with the monthly total, both in the dashboard's base currency. */
export interface BudgetStatus {
  limit: number;
  spent: number;
  remaining: number;
  usedPercent: number;
  status: BudgetState;
}

export interface DashboardSummary {
  totalMonthlyExpense: number;
  baseCurrency: Currency;
  activeSubscriptionsCount: number;
  totalYearlyExpense: number;
  byCategory: CategoryTotal[];
  budget?: BudgetStatus;
}

export interface Payment {
  subscriptionId: string;
  name: string;
  category: Category;
  /** Calendar day of the payment, YYYY-MM-DD (UTC). */
  date: string;
  price: number;
  currency: Currency;
  /** price converted to the base currency, rounded to 2 decimals half up. */
  amount: number;
}

export interface ForecastMonth {
  /** YYYY-MM */
  month: string;
  total: number;
  payments: Payment[];
}

export interface Forecast {
  baseCurrency: Currency;
  months: ForecastMonth[];
  total: number;
}

export interface SimulationTotals {
  monthly: number;
  yearly: number;
  activeSubscriptionsCount: number;
}

export interface Simulation {
  baseCurrency: Currency;
  current: SimulationTotals;
  simulated: SimulationTotals;
  monthlySaving: number;
  yearlySaving: number;
}

export const INSIGHT_TYPES = ["TRIAL_ENDING", "BUDGET_EXCEEDED", "PRICE_INCREASE", "SAME_CATEGORY", "HIGH_SHARE"] as const;
export type InsightType = (typeof INSIGHT_TYPES)[number];

/** A savings suggestion. `amount` is always a yearly amount in the base currency (meaning per type in the contract). */
export interface Insight {
  type: InsightType;
  subscriptionIds: string[];
  amount: number;
  baseCurrency: Currency;
  date?: string;
  category?: Category;
  oldPrice?: number;
  newPrice?: number;
  currency?: Currency;
  sharePercent?: number;
}

/** The last price increase of a subscription, kept for the savings assistant. */
export interface PriceChange {
  subscriptionId: string;
  oldPrice: number;
  newPrice: number;
  currency: Currency;
  changedAt: string;
}

/** Days before a payment or trial end on which a reminder is sent (#69). */
export const REMINDER_DAYS = [1, 3, 7] as const;
export type ReminderDay = (typeof REMINDER_DAYS)[number];

/** Per-user reminder settings (#69). The locale is the language of the e-mails. */
export interface NotificationSettings {
  email: string | null;
  emailEnabled: boolean;
  daysBefore: ReminderDay[];
  locale: Locale;
}

/** One reminder that is due: a payment or the end of a free trial. */
export interface DueReminder {
  kind: "PAYMENT" | "TRIAL_END";
  subscriptionId: string;
  name: string;
  /** Day of the payment or trial end, YYYY-MM-DD. */
  dueDate: string;
  daysBefore: ReminderDay;
  price: number;
  currency: Currency;
}
