// Mirrors components.schemas in api/openapi.yaml v0.5.0 (generate with openapi-typescript once the contract is stable).
export type Currency = "TRY" | "USD" | "EUR";
export type BillingCycle = "MONTHLY" | "YEARLY";
export type SubscriptionStatus = "ACTIVE" | "PAUSED" | "CANCELLED";
export type Locale = "tr-TR" | "en-US";

export const CURRENCIES: readonly Currency[] = ["TRY", "USD", "EUR"];
export const BILLING_CYCLES: readonly BillingCycle[] = ["MONTHLY", "YEARLY"];
export const STATUSES: readonly SubscriptionStatus[] = ["ACTIVE", "PAUSED", "CANCELLED"];
export type Category = "VIDEO" | "MUSIC" | "GAMING" | "SOFTWARE" | "CLOUD" | "NEWS" | "EDUCATION" | "FITNESS" | "OTHER";
export const CATEGORIES: readonly Category[] = ["VIDEO", "MUSIC", "GAMING", "SOFTWARE", "CLOUD", "NEWS", "EDUCATION", "FITNESS", "OTHER"];

export interface Subscription {
  id: string;
  name: string;
  price: number;
  currency: Currency;
  billingCycle: BillingCycle;
  renewalDate: string;
  status: SubscriptionStatus;
  category: Category;
  /** End of a free trial (date-time); absent when there is no trial. */
  trialEndsAt?: string;
}
export type NewSubscription = Omit<Subscription, "id" | "status" | "category" | "trialEndsAt"> & { category?: Category; trialEndsAt?: string };
/** trialEndsAt: null removes the trial. */
export type UpdateSubscription = Partial<Omit<Subscription, "id" | "trialEndsAt">> & { trialEndsAt?: string | null };

export interface CategoryTotal { category: Category; monthlyTotal: number; count: number }
export interface Budget { amount: number; currency: Currency }
export interface BudgetStatus { limit: number; spent: number; remaining: number; usedPercent: number; status: "OK" | "WARNING" | "EXCEEDED" }

export interface DashboardSummary {
  totalMonthlyExpense: number;
  baseCurrency: Currency;
  activeSubscriptionsCount: number;
  totalYearlyExpense?: number;
  byCategory?: CategoryTotal[];
  budget?: BudgetStatus;
}

export interface Payment { subscriptionId: string; name: string; category: Category; date: string; price: number; currency: Currency; amount: number }
export interface ForecastMonth { month: string; total: number; payments: Payment[] }
export interface Forecast { baseCurrency: Currency; months: ForecastMonth[]; total: number }

export interface SimulationTotals { monthly: number; yearly: number; activeSubscriptionsCount: number }
export interface Simulation { baseCurrency: Currency; current: SimulationTotals; simulated: SimulationTotals; monthlySaving: number; yearlySaving: number }

export type InsightType = "TRIAL_ENDING" | "BUDGET_EXCEEDED" | "PRICE_INCREASE" | "SAME_CATEGORY" | "HIGH_SHARE";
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

/** RFC 9457 problem details; `code` is stable, `title`/`detail` are localized by the API. */
export interface Problem {
  type: string;
  title: string;
  status: 400 | 401 | 404 | 409 | number;
  code: string;
  detail?: string;
}

// e-mail reminders (#69)
export type ReminderDay = 1 | 3 | 7;
export const REMINDER_DAYS: readonly ReminderDay[] = [1, 3, 7];
export interface NotificationSettings { email: string | null; emailEnabled: boolean; daysBefore: ReminderDay[]; locale: Locale }
export type NotificationSettingsUpdate = Omit<NotificationSettings, "locale">;
export interface TestNotificationResult { to: string; transport: "smtp" | "log" }

// local accounts (contract v0.6.0)
export interface Credentials { email: string; password: string }
export interface CurrentUser { id: string; email: string | null }
export interface AuthResult { token: string; expiresAt: string; user: { id: string; email: string } }
