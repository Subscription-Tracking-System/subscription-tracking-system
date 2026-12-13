import { paymentDaysInMonth } from "../domain/schedule.js";
import { invalidInput } from "../errors.js";
import { reminderEmail, testEmail } from "../mail/reminder-email.js";
import type { Mailer } from "../mail/mailer.js";
import type { NotificationRepository } from "../repository/notification-repository.js";
import type { SubscriptionRepository } from "../repository/subscription-repository.js";
import { REMINDER_DAYS, type DueReminder, type Locale, type NotificationSettings, type Subscription } from "../types.js";

export const DEFAULT_SETTINGS: Omit<NotificationSettings, "locale"> = { email: null, emailEnabled: false, daysBefore: [...REMINDER_DAYS] };

const DAY = 86_400_000;
const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/**
 * Reminders due on `now`'s UTC day for one user: a payment or a trial end exactly 1, 3 or 7 days ahead
 * (as chosen in daysBefore). Only ACTIVE subscriptions; payment days follow the forecast schedule, so
 * payments before a trial ends are not reminded.
 */
export function dueReminders(subs: readonly Subscription[], daysBefore: readonly number[], now: Date): DueReminder[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const out: DueReminder[] = [];
  for (const s of subs) {
    if (s.status !== "ACTIVE") continue;
    for (const d of daysBefore) {
      const target = new Date(today + d * DAY);
      const key = dayKey(target.getTime());
      const base = { subscriptionId: s.id, name: s.name, dueDate: key, daysBefore: d as DueReminder["daysBefore"], price: s.price, currency: s.currency };
      if (paymentDaysInMonth(s, target.getUTCFullYear(), target.getUTCMonth()).includes(key)) out.push({ kind: "PAYMENT", ...base });
      if (s.trialEndsAt !== undefined && s.trialEndsAt.slice(0, 10) === key) out.push({ kind: "TRIAL_END", ...base });
    }
  }
  return out;
}

export interface ReminderRunResult {
  users: number;
  emails: number;
  reminders: number;
  failures: number;
}

/** Notification Service (#69): settings, the reminder run and a test e-mail. */
export class NotificationService {
  constructor(
    private readonly repo: NotificationRepository,
    private readonly subs: SubscriptionRepository,
    private readonly mailer: Mailer,
    private readonly now: () => Date = () => new Date(),
    private readonly log: (msg: string) => void = console.error,
  ) {}

  get transport() {
    return this.mailer.transport;
  }

  get(userId: string, locale: Locale): NotificationSettings {
    return this.repo.find(userId) ?? { ...DEFAULT_SETTINGS, daysBefore: [...DEFAULT_SETTINGS.daysBefore], locale };
  }

  /** The e-mails are written in the language of the request that saved the settings. */
  save(userId: string, settings: Omit<NotificationSettings, "locale">, locale: Locale): NotificationSettings {
    return this.repo.save(userId, { ...settings, locale });
  }

  async sendTest(userId: string, locale: Locale): Promise<{ to: string; transport: "smtp" | "log" }> {
    const email = this.repo.find(userId)?.email;
    if (!email) throw invalidInput("notificationEmail");
    await this.mailer.send({ to: email, ...testEmail(locale) });
    return { to: email, transport: this.mailer.transport };
  }

  /**
   * One reminder run (scheduled hourly by the server): every user with e-mail reminders gets at most
   * one e-mail with the reminders due today that were not sent before. A failed send is logged and
   * retried on the next run; it never stops the other users' e-mails.
   */
  async runOnce(): Promise<ReminderRunResult> {
    const result: ReminderRunResult = { users: 0, emails: 0, reminders: 0, failures: 0 };
    const now = this.now();
    for (const { userId, settings } of this.repo.listEmailEnabled()) {
      result.users += 1;
      const due = dueReminders(this.subs.findByUser(userId, "ACTIVE"), settings.daysBefore, now)
        .filter((r) => !this.repo.wasSent({ userId, ...r }));
      if (due.length === 0) continue;
      try {
        await this.mailer.send({ to: settings.email!, ...reminderEmail(due, settings.locale) });
        for (const r of due) this.repo.markSent({ userId, ...r }, now.toISOString());
        result.emails += 1;
        result.reminders += due.length;
      } catch (e) {
        result.failures += 1;
        this.log(`reminder e-mail to user ${userId} failed: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    return result;
  }
}
