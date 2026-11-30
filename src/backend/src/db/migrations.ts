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
];
