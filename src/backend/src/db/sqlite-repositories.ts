import { normalizeName } from "../domain/name-normalizer.js";
import { EmailTakenError, emailKey, type Account, type AccountRepository } from "../repository/account-repository.js";
import type { BudgetRepository } from "../repository/budget-repository.js";
import type { PasswordReset, PasswordResetRepository } from "../repository/password-reset-repository.js";
import type { NotificationRepository, SentReminderKey } from "../repository/notification-repository.js";
import { DuplicateNameError, type SubscriptionRepository } from "../repository/subscription-repository.js";
import type { Budget, Category, Currency, Locale, NotificationSettings, PriceChange, ReminderDay, Subscription, SubscriptionStatus } from "../types.js";
import { ensureUser, transaction, type Database } from "./database.js";

type Row = Record<string, string | number | null>;

const toSubscription = (r: Row): Subscription => {
  const s: Subscription = {
    id: r.id as string,
    name: r.name as string,
    price: r.price as number,
    currency: r.currency as Currency,
    billingCycle: r.billing_cycle as Subscription["billingCycle"],
    renewalDate: r.renewal_date as string,
    status: r.status as SubscriptionStatus,
    category: r.category as Category,
  };
  if (r.trial_ends_at !== null) s.trialEndsAt = r.trial_ends_at as string;
  return s;
};

const isUniqueViolation = (e: unknown) => e instanceof Error && /UNIQUE constraint failed: subscriptions\.user_id, subscriptions\.name_key/.test(e.message);

/**
 * Subscription Repository on SQLite (#65). Same contract as the in-memory one; the unique-name rule is
 * also a UNIQUE (user_id, name_key) constraint, so it holds even across processes (NFR-REL-03).
 */
export class SqliteSubscriptionRepository implements SubscriptionRepository {
  constructor(private readonly db: Database, private readonly now: () => Date = () => new Date()) {}

  findByUser(userId: string, status?: SubscriptionStatus) {
    const rows = status
      ? this.db.prepare("SELECT * FROM subscriptions WHERE user_id = ? AND status = ? ORDER BY created_at, rowid").all(userId, status)
      : this.db.prepare("SELECT * FROM subscriptions WHERE user_id = ? ORDER BY created_at, rowid").all(userId);
    return (rows as Row[]).map(toSubscription);
  }

  findById(userId: string, id: string) {
    const r = this.db.prepare("SELECT * FROM subscriptions WHERE user_id = ? AND id = ?").get(userId, id) as Row | undefined;
    return r ? toSubscription(r) : undefined;
  }

  existsByNormalizedName(userId: string, normalized: string, excludeId?: string) {
    const r = this.db.prepare("SELECT 1 AS x FROM subscriptions WHERE user_id = ? AND name_key = ? AND id <> ?").get(userId, normalized, excludeId ?? "");
    return r !== undefined;
  }

  nextId() {
    const r = this.db.prepare("UPDATE counters SET value = value + 1 WHERE name = 'subscription' RETURNING value").get() as { value: number };
    return `SUB-${r.value}`;
  }

  save(userId: string, sub: Subscription) {
    const now = this.now().toISOString();
    try {
      transaction(this.db, () => {
        ensureUser(this.db, userId, now);
        const owner = this.db.prepare("SELECT user_id FROM subscriptions WHERE id = ?").get(sub.id) as { user_id: string } | undefined;
        if (owner && owner.user_id !== userId) throw new Error("subscription id belongs to another user");
        this.db.prepare(`
          INSERT INTO subscriptions (id, user_id, name, name_key, price, currency, billing_cycle, renewal_date, status, category, trial_ends_at, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (id) DO UPDATE SET
            name = excluded.name, name_key = excluded.name_key, price = excluded.price, currency = excluded.currency,
            billing_cycle = excluded.billing_cycle, renewal_date = excluded.renewal_date, status = excluded.status,
            category = excluded.category, trial_ends_at = excluded.trial_ends_at, updated_at = excluded.updated_at
        `).run(sub.id, userId, sub.name, normalizeName(sub.name), sub.price, sub.currency, sub.billingCycle, sub.renewalDate,
          sub.status, sub.category, sub.trialEndsAt ?? null, now, now);
      });
    } catch (e) {
      if (isUniqueViolation(e)) throw new DuplicateNameError();
      throw e;
    }
    return this.findById(userId, sub.id)!;
  }

  delete(userId: string, id: string) {
    // price_changes rows go with ON DELETE CASCADE
    return Number(this.db.prepare("DELETE FROM subscriptions WHERE user_id = ? AND id = ?").run(userId, id).changes) > 0;
  }

  recordPriceChange(userId: string, c: PriceChange) {
    this.db.prepare(`
      INSERT INTO price_changes (subscription_id, user_id, old_price, new_price, currency, changed_at) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (subscription_id) DO UPDATE SET old_price = excluded.old_price, new_price = excluded.new_price,
        currency = excluded.currency, changed_at = excluded.changed_at
    `).run(c.subscriptionId, userId, c.oldPrice, c.newPrice, c.currency, c.changedAt);
  }

  clearPriceChange(userId: string, subscriptionId: string) {
    this.db.prepare("DELETE FROM price_changes WHERE user_id = ? AND subscription_id = ?").run(userId, subscriptionId);
  }

  findPriceChanges(userId: string) {
    return (this.db.prepare("SELECT * FROM price_changes WHERE user_id = ? ORDER BY changed_at").all(userId) as Row[]).map((r) => ({
      subscriptionId: r.subscription_id as string,
      oldPrice: r.old_price as number,
      newPrice: r.new_price as number,
      currency: r.currency as Currency,
      changedAt: r.changed_at as string,
    }));
  }
}

/** Budget Repository on SQLite (#65). */
export class SqliteBudgetRepository implements BudgetRepository {
  constructor(private readonly db: Database, private readonly now: () => Date = () => new Date()) {}

  find(userId: string): Budget | undefined {
    const r = this.db.prepare("SELECT amount, currency FROM budgets WHERE user_id = ?").get(userId) as Row | undefined;
    return r ? { amount: r.amount as number, currency: r.currency as Currency } : undefined;
  }

  save(userId: string, b: Budget) {
    const now = this.now().toISOString();
    transaction(this.db, () => {
      ensureUser(this.db, userId, now);
      this.db.prepare(`
        INSERT INTO budgets (user_id, amount, currency, updated_at) VALUES (?, ?, ?, ?)
        ON CONFLICT (user_id) DO UPDATE SET amount = excluded.amount, currency = excluded.currency, updated_at = excluded.updated_at
      `).run(userId, b.amount, b.currency, now);
    });
    return { ...b };
  }

  delete(userId: string) {
    return Number(this.db.prepare("DELETE FROM budgets WHERE user_id = ?").run(userId).changes) > 0;
  }
}

const toSettings = (r: Row): NotificationSettings => ({
  email: r.email as string | null,
  emailEnabled: r.email_enabled === 1,
  daysBefore: String(r.days_before).split(",").filter(Boolean).map(Number) as ReminderDay[],
  locale: r.locale as Locale,
});

/** Reminder settings and sent reminders on SQLite (#69). */
export class SqliteNotificationRepository implements NotificationRepository {
  constructor(private readonly db: Database, private readonly now: () => Date = () => new Date()) {}

  find(userId: string) {
    const r = this.db.prepare("SELECT * FROM notification_settings WHERE user_id = ?").get(userId) as Row | undefined;
    return r ? toSettings(r) : undefined;
  }

  save(userId: string, s: NotificationSettings) {
    const now = this.now().toISOString();
    transaction(this.db, () => {
      ensureUser(this.db, userId, now);
      this.db.prepare(`
        INSERT INTO notification_settings (user_id, email, email_enabled, days_before, locale, updated_at) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT (user_id) DO UPDATE SET email = excluded.email, email_enabled = excluded.email_enabled,
          days_before = excluded.days_before, locale = excluded.locale, updated_at = excluded.updated_at
      `).run(userId, s.email, s.emailEnabled ? 1 : 0, s.daysBefore.join(","), s.locale, now);
    });
    return this.find(userId)!;
  }

  listEmailEnabled() {
    return (this.db.prepare("SELECT * FROM notification_settings WHERE email_enabled = 1 AND email IS NOT NULL ORDER BY user_id").all() as Row[])
      .map((r) => ({ userId: r.user_id as string, settings: toSettings(r) }));
  }

  wasSent(k: SentReminderKey) {
    return this.db.prepare(
      "SELECT 1 AS x FROM sent_reminders WHERE user_id = ? AND subscription_id = ? AND kind = ? AND due_date = ? AND days_before = ?",
    ).get(k.userId, k.subscriptionId, k.kind, k.dueDate, k.daysBefore) !== undefined;
  }

  markSent(k: SentReminderKey, sentAt: string) {
    this.db.prepare(
      "INSERT OR IGNORE INTO sent_reminders (user_id, subscription_id, kind, due_date, days_before, sent_at) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(k.userId, k.subscriptionId, k.kind, k.dueDate, k.daysBefore, sentAt);
  }
}

/** Local accounts (v3). The e-mail is unique by its lower-case key; the user row is created with the account. */
export class SqliteAccountRepository implements AccountRepository {
  constructor(private readonly db: Database) {}

  findByEmail(email: string) {
    return this.toAccount(this.db.prepare("SELECT * FROM accounts WHERE email_key = ?").get(emailKey(email)));
  }
  findByUserId(userId: string) {
    return this.toAccount(this.db.prepare("SELECT * FROM accounts WHERE user_id = ?").get(userId));
  }
  create(account: Account) {
    try {
      transaction(this.db, () => {
        ensureUser(this.db, account.userId, account.createdAt);
        this.db
          .prepare("INSERT INTO accounts (user_id, email, email_key, password_hash, created_at) VALUES (?, ?, ?, ?, ?)")
          .run(account.userId, account.email, emailKey(account.email), account.passwordHash, account.createdAt);
      });
    } catch (e) {
      if (e instanceof Error && /UNIQUE constraint failed: accounts\.email_key/.test(e.message)) throw new EmailTakenError();
      throw e;
    }
  }
  updatePassword(userId: string, passwordHash: string, changedAt: string) {
    this.db.prepare("UPDATE accounts SET password_hash = ?, password_changed_at = ? WHERE user_id = ?").run(passwordHash, changedAt, userId);
  }
  private toAccount(row: unknown): Account | undefined {
    if (!row) return undefined;
    const r = row as { user_id: string; email: string; password_hash: string; created_at: string; password_changed_at: string | null };
    const a: Account = { userId: r.user_id, email: r.email, passwordHash: r.password_hash, createdAt: r.created_at };
    if (r.password_changed_at) a.passwordChangedAt = r.password_changed_at;
    return a;
  }
}

/** Password resets on SQLite (migration v4). consume() is one UPDATE, so a token works only once. */
export class SqlitePasswordResetRepository implements PasswordResetRepository {
  constructor(private readonly db: Database) {}

  create(reset: PasswordReset) {
    this.db
      .prepare("INSERT INTO password_resets (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
      .run(reset.tokenHash, reset.userId, reset.createdAt, reset.expiresAt);
  }
  consume(tokenHash: string, now: string) {
    const row = this.db
      .prepare("UPDATE password_resets SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ? RETURNING user_id")
      .get(now, tokenHash, now) as { user_id: string } | undefined;
    return row?.user_id;
  }
  deleteForUser(userId: string) {
    this.db.prepare("DELETE FROM password_resets WHERE user_id = ?").run(userId);
  }
}
