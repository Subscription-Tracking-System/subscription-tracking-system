/**
 * Database schema of release 1 (#64, #65), applied in order by openDatabase(). Each entry is one
 * schema version; never edit an applied migration, add a new one instead. The same DDL is shown with
 * the ERD in docs/sprint-3/database.md.
 */
export const MIGRATIONS: readonly string[] = [
  // v1: users, subscriptions, price history, budgets, id sequence
  `
  CREATE TABLE users (
    id          TEXT PRIMARY KEY,
    created_at  TEXT NOT NULL
  );

  CREATE TABLE subscriptions (
    id             TEXT PRIMARY KEY,
    user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name           TEXT NOT NULL CHECK (length(trim(name)) > 0),
    name_key       TEXT NOT NULL,
    price          REAL NOT NULL CHECK (price >= 0),
    currency       TEXT NOT NULL CHECK (currency IN ('TRY', 'USD', 'EUR')),
    billing_cycle  TEXT NOT NULL CHECK (billing_cycle IN ('MONTHLY', 'YEARLY')),
    renewal_date   TEXT NOT NULL,
    status         TEXT NOT NULL CHECK (status IN ('ACTIVE', 'PAUSED', 'CANCELLED')),
    category       TEXT NOT NULL DEFAULT 'OTHER'
                   CHECK (category IN ('VIDEO', 'MUSIC', 'GAMING', 'SOFTWARE', 'CLOUD', 'NEWS', 'EDUCATION', 'FITNESS', 'OTHER')),
    trial_ends_at  TEXT,
    created_at     TEXT NOT NULL,
    updated_at     TEXT NOT NULL,
    UNIQUE (user_id, name_key)
  );
  CREATE INDEX idx_subscriptions_user_status ON subscriptions (user_id, status);

  CREATE TABLE price_changes (
    subscription_id  TEXT PRIMARY KEY REFERENCES subscriptions(id) ON DELETE CASCADE,
    user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    old_price        REAL NOT NULL CHECK (old_price >= 0),
    new_price        REAL NOT NULL CHECK (new_price >= 0),
    currency         TEXT NOT NULL CHECK (currency IN ('TRY', 'USD', 'EUR')),
    changed_at       TEXT NOT NULL
  );

  CREATE TABLE budgets (
    user_id     TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    amount      REAL NOT NULL CHECK (amount > 0),
    currency    TEXT NOT NULL CHECK (currency IN ('TRY', 'USD', 'EUR')),
    updated_at  TEXT NOT NULL
  );

  CREATE TABLE counters (
    name   TEXT PRIMARY KEY,
    value  INTEGER NOT NULL
  );
  INSERT INTO counters (name, value) VALUES ('subscription', 8090);
  `,
  // v2 (#69): reminder settings and the reminders already sent
  `
  CREATE TABLE notification_settings (
    user_id        TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    email          TEXT,
    email_enabled  INTEGER NOT NULL DEFAULT 0 CHECK (email_enabled IN (0, 1)),
    days_before    TEXT NOT NULL DEFAULT '1,3,7',
    locale         TEXT NOT NULL DEFAULT 'en-US' CHECK (locale IN ('tr-TR', 'en-US')),
    updated_at     TEXT NOT NULL,
    CHECK (email_enabled = 0 OR email IS NOT NULL)
  );

  CREATE TABLE sent_reminders (
    user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subscription_id  TEXT NOT NULL,
    kind             TEXT NOT NULL CHECK (kind IN ('PAYMENT', 'TRIAL_END')),
    due_date         TEXT NOT NULL,
    days_before      INTEGER NOT NULL CHECK (days_before IN (1, 3, 7)),
    sent_at          TEXT NOT NULL,
    PRIMARY KEY (user_id, subscription_id, kind, due_date, days_before)
  );
  `,
  // v3: local accounts (sign-up / sign-in). Users from the development test tokens have no account.
  `
  CREATE TABLE accounts (
    user_id        TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    email          TEXT NOT NULL CHECK (length(email) BETWEEN 3 AND 254),
    email_key      TEXT NOT NULL UNIQUE,
    password_hash  TEXT NOT NULL,
    created_at     TEXT NOT NULL
  );
  `,
  // v4: password reset. A reset link holds a random token; only its SHA-256 is stored, it works once and
  // for 30 minutes. password_changed_at makes session tokens issued before a reset invalid.
  `
  ALTER TABLE accounts ADD COLUMN password_changed_at TEXT;

  CREATE TABLE password_resets (
    token_hash  TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at  TEXT NOT NULL,
    expires_at  TEXT NOT NULL,
    used_at     TEXT
  );
  CREATE INDEX password_resets_user ON password_resets (user_id);
  `,
];
