# Database: schema, data management and recovery (#64, #65)

Implementation: Furkan Uğurlu. Review: Ece (architecture, #64), Mona (Docker volume and deployment, #86), Baran (DB tests, #85).

## 1. Decision

| Question | Decision | Why |
|---|---|---|
| Engine | **SQLite** (the engine built into Node.js 22.13+, `node:sqlite`) | One file, no separate database server or native module to compile. It runs the same on Windows, Linux and in Docker, and is enough for a single API instance. |
| Where the file lives | `DB_PATH`, e.g. `/data/subscriptions.db` on a Docker volume | The data survives container restarts and redeploys. |
| Without `DB_PATH` | In-memory repositories, as in the MVP | Fast tests and quick local runs. |
| Switching engines later | Only `src/backend/src/db/` changes | Services depend on the `SubscriptionRepository` and `BudgetRepository` interfaces (NFR-MNT-04). A PostgreSQL implementation would be one more class. |

## 2. Entity-relationship diagram

```mermaid
erDiagram
    users ||--o{ subscriptions : owns
    users ||--o| budgets : sets
    users ||--o{ price_changes : owns
    subscriptions ||--o| price_changes : "last price change"

    users {
        TEXT id PK "from the auth token, e.g. user-1"
        TEXT created_at
    }
    subscriptions {
        TEXT id PK "SUB-8091"
        TEXT user_id FK
        TEXT name
        TEXT name_key "trim + lower case; UNIQUE with user_id"
        REAL price "CHECK >= 0"
        TEXT currency "TRY, USD, EUR"
        TEXT billing_cycle "MONTHLY, YEARLY"
        TEXT renewal_date "ISO 8601 date-time"
        TEXT status "ACTIVE, PAUSED, CANCELLED"
        TEXT category "9 categories, default OTHER"
        TEXT trial_ends_at "nullable"
        TEXT created_at
        TEXT updated_at
    }
    budgets {
        TEXT user_id PK, FK
        REAL amount "CHECK > 0"
        TEXT currency
        TEXT updated_at
    }
    price_changes {
        TEXT subscription_id PK, FK
        TEXT user_id FK
        REAL old_price
        REAL new_price
        TEXT currency
        TEXT changed_at
    }
    counters {
        TEXT name PK "subscription"
        INTEGER value "last id number"
    }
    schema_version {
        INTEGER version
    }
```

The exact DDL is the single source in `src/backend/src/db/migrations.ts`. Migration v2 (reminder settings and sent reminders, #69) is described in [reminders.md](reminders.md), migration v3 (local accounts) in [authentication.md](authentication.md), migration v4 (password reset: `accounts.password_changed_at` and the `password_resets` table, #138) in [authentication.md](authentication.md), section 8. The full ERD with these tables is in `docs/architecture/architecture.md`, section 7.

## 3. How the data is protected

| Concern | How |
|---|---|
| Ownership (FR-12, BR-06) | Every query filters by `user_id`. A subscription id cannot be written by a second user, and the foreign keys tie every row to a user. |
| Unique names (BR-05, NFR-REL-03) | `UNIQUE (user_id, name_key)` in the schema, on top of the service check. Two parallel requests cannot both succeed. |
| Valid values | `CHECK` constraints on currency, cycle, status, category, price ≥ 0 and budget > 0. The API validates first; the schema is the last line of defence. |
| Atomic writes | Writes that touch more than one table run in a transaction (`BEGIN IMMEDIATE … COMMIT`, rolled back on error). |
| Durability | WAL journal mode and `busy_timeout` 5 s; the server closes the database cleanly on SIGTERM. |
| Deleting data | Deleting a subscription removes its price history (`ON DELETE CASCADE`). |
| Money | Prices are stored as REAL (IEEE 754 double), exactly the JavaScript number the API received, so nothing drifts. All arithmetic stays in the services (exact decimals). |
| Schema changes | Numbered migrations recorded in `schema_version` and applied once at start-up, each in a transaction. An app refuses a database whose schema is newer than itself. |
| Personal data | The user id, the account e-mail and its salted scrypt password hash, the SHA-256 of open password reset links (30 minutes, one use), the reminder e-mail address and the subscription data. Passwords and reset link tokens themselves are never stored. |

## 4. Running with the database

```sh
cd src/backend && npm run build
DB_PATH=./data/subscriptions.db STATIC_DIR=../frontend/dist npm start
```

`GET /health` also pings the database and answers `503 {"status":"unavailable"}` if it cannot be reached. Docker can use this as the health check.

**For the Docker setup (Mona, #86):**
- mount a volume at the folder of `DB_PATH`, e.g. `-v sts-data:/data` with `DB_PATH=/data/subscriptions.db`;
- the image needs Node.js 22.13 or newer (`node:22-alpine` is);
- no database container is needed.

## 5. Backup and recovery

| Task | Command |
|---|---|
| Backup while the app runs | `sqlite3 /data/subscriptions.db ".backup '/backup/subscriptions-$(date +%F).db'"` |
| Backup with the app stopped | Copy `subscriptions.db` (and `-wal` / `-shm` if present) |
| Restore | Stop the app, put the backup file at `DB_PATH`, start the app; migrations bring an older backup up to date |
| Recovery demo | Add data, stop the container, start it again: the data is still there |

The recovery demo is automated in `tests/database.test.ts` ("keeps all data after the app restarts"). It was also checked by hand with the real server and the end-to-end run (51/51) on a database file.

## 6. Tests

| What | Where |
|---|---|
| Every HTTP test suite (API, contract responses, features, operations) runs twice: in memory and on SQLite | `vitest.workspace.ts`, `tests/helpers.ts` |
| The same repository contract on both storages: CRUD per user, order, unique names, price history, budgets, exact prices | `tests/database.test.ts` |
| Restart keeps data, migrations run once, newer schema refused, CHECK and FOREIGN KEY constraints, rollback, health 503 | `tests/database.test.ts` |
| Password reset on both storages: one use, expiry, other links removed, older sessions rejected, timing windows (migration v4) | `tests/password-reset.test.ts` |
