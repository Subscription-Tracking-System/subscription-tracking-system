import type { NewSubscription } from "../api/types";
import { toRenewalDate } from "./money";

const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * "Try with sample data" on an empty account: a few subscriptions that show every part of the app
 * (both currencies' conversion, a yearly plan, a free trial, several categories, payments spread over
 * the next weeks). They are created with the normal POST /subscriptions, so they are ordinary data the
 * user can edit or delete. Each name ends in "(sample)" / "(örnek)" so it is never mistaken for a real
 * plan, and the prices are round example figures, not current prices of these services (the catalog
 * keeps no prices for that reason).
 */
export function sampleSubscriptions(today: string, suffix: string): NewSubscription[] {
  const s = (name: string, price: number, currency: NewSubscription["currency"], billingCycle: NewSubscription["billingCycle"],
    category: NonNullable<NewSubscription["category"]>, inDays: number, trialDays?: number): NewSubscription => ({
    name: `${name} (${suffix})`, price, currency, billingCycle, category, renewalDate: toRenewalDate(addDays(today, inDays)),
    ...(trialDays === undefined ? {} : { trialEndsAt: toRenewalDate(addDays(today, trialDays)) }),
  });
  return [
    s("Netflix", 230, "TRY", "MONTHLY", "VIDEO", 3),
    s("Spotify", 100, "TRY", "MONTHLY", "MUSIC", 9),
    s("iCloud+", 40, "TRY", "MONTHLY", "CLOUD", 15),
    s("ChatGPT Plus", 20, "USD", "MONTHLY", "SOFTWARE", 21),
    s("Microsoft 365", 900, "TRY", "YEARLY", "SOFTWARE", 45),
    s("Duolingo Super", 1200, "TRY", "YEARLY", "EDUCATION", 5, 5),
  ];
}
