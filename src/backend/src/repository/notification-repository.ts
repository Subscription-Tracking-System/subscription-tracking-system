import type { NotificationSettings, ReminderDay } from "../types.js";

/** Identifies one reminder e-mail, so the same reminder is never sent twice. */
export interface SentReminderKey {
  userId: string;
  subscriptionId: string;
  kind: "PAYMENT" | "TRIAL_END";
  dueDate: string;
  daysBefore: ReminderDay;
}

/** Storage of reminder settings and of the reminders already sent (#69). Scoped by user. */
export interface NotificationRepository {
  find(userId: string): NotificationSettings | undefined;
  save(userId: string, settings: NotificationSettings): NotificationSettings;
  /** Users with e-mail reminders switched on and an address set. */
  listEmailEnabled(): { userId: string; settings: NotificationSettings }[];
  wasSent(key: SentReminderKey): boolean;
  markSent(key: SentReminderKey, sentAt: string): void;
}

const keyOf = (k: SentReminderKey) => [k.userId, k.subscriptionId, k.kind, k.dueDate, k.daysBefore].join("|");

export class InMemoryNotificationRepository implements NotificationRepository {
  private readonly settings = new Map<string, NotificationSettings>();
  private readonly sent = new Set<string>();

  find(userId: string) {
    const s = this.settings.get(userId);
    return s ? { ...s, daysBefore: [...s.daysBefore] } : undefined;
  }
  save(userId: string, s: NotificationSettings) {
    this.settings.set(userId, { ...s, daysBefore: [...s.daysBefore] });
    return this.find(userId)!;
  }
  listEmailEnabled() {
    return [...this.settings].filter(([, s]) => s.emailEnabled && s.email).map(([userId]) => ({ userId, settings: this.find(userId)! }));
  }
  wasSent(k: SentReminderKey) {
    return this.sent.has(keyOf(k));
  }
  markSent(k: SentReminderKey) {
    this.sent.add(keyOf(k));
  }
}
