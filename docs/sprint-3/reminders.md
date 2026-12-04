# Payment reminders by e-mail and browser notification (#69)

Sprint 3 scope addition, feature 3 ("payment calendar and reminders"). Owner of the integration: Furkan Uğurlu.
Contract: `api/openapi.yaml` v0.5.0, tag **Notifications** (additive; no existing operation changed).

## What the user gets

| Channel | Where it is set | When it fires |
|---|---|---|
| E-mail | Bell button in the header → **Reminders** dialog: address, "Remind me by e-mail", 1 / 3 / 7 days before | The server checks every `REMINDER_INTERVAL_MINUTES` (default 60) and sends one e-mail per user with every payment or free-trial end that is exactly 1, 3 or 7 days away |
| Browser notification | Same dialog: "Show browser notifications on this device" (asks the browser for permission) | While the app is open in that browser, once per item and day |

- Only **ACTIVE** subscriptions are reminded. While a free trial runs, the trial end is reminded instead of the payments before it.
- The payment dates come from the same schedule as the calendar and forecast (`src/backend/src/domain/schedule.ts`): monthly repeats, yearly in its month, the 31st on the last day of shorter months.
- E-mails are in the language the settings were saved in (TR or EN), with amounts and dates formatted for that language.
- A reminder is never sent twice: each sent one is stored in `sent_reminders` (user, subscription, kind, due date, days before). If the mail server fails, nothing is marked sent and the next run tries again; other users are not affected.

## API

| Operation | Method and path | Result |
|---|---|---|
| `getNotificationSettings` | `GET /notifications/settings` | 200 settings (defaults until saved: e-mail off, days 1/3/7) |
| `updateNotificationSettings` | `PUT /notifications/settings` | 200 saved settings; 400 when `emailEnabled` is true without a valid address or the days are not a non-empty subset of 1, 3, 7 |
| `sendTestNotification` | `POST /notifications/test` | 202 `{to, transport}`; 400 without a saved address; 500 `INTERNAL_ERROR` when the mail server refuses (details only in the server log; documented in the contract since v0.6.1) |

All three need the Bearer token (401 otherwise) and honour `Accept-Language` like every other endpoint.

## Storage

Migration **v2** (`src/backend/src/db/migrations.ts`) adds two tables; existing databases are upgraded on start.

```mermaid
erDiagram
  users ||--o| notification_settings : has
  users ||--o{ sent_reminders : received
  notification_settings {
    text user_id PK
    text email
    int email_enabled
    text days_before
    text locale
    text updated_at
  }
  sent_reminders {
    text user_id PK
    text subscription_id PK
    text kind PK
    text due_date PK
    int days_before PK
    text sent_at
  }
```

`subscription_id` in `sent_reminders` is deliberately not a foreign key, so the history survives a deleted subscription.
`CHECK (email_enabled = 0 OR email IS NOT NULL)` keeps the rule "no e-mail reminders without an address" in the database too.

## Running it (for Mona, #86)

| Variable | Example | Note |
|---|---|---|
| `SMTP_URL` | `smtp://mailpit:1025` | Unset → e-mails are written to the server log (`transport: "log"`), so the app works without a mail server |
| `MAIL_FROM` | `Team 5 <no-reply@example.com>` | Optional |
| `REMINDER_INTERVAL_MINUTES` | `60` | `0` turns the background run off |

For the demo, a **Mailpit** container catches every e-mail without sending it to the internet:

```yaml
services:
  app:
    environment:
      DB_PATH: /data/subscriptions.db
      SMTP_URL: smtp://mailpit:1025
    depends_on: [mailpit]
  mailpit:
    image: axllent/mailpit
    ports: ["8025:8025"]   # web UI: http://localhost:8025
```

Then: open the app → bell → enter any address, tick "Remind me by e-mail" → Save → **Send a test e-mail** → the mail shows up in Mailpit.
For a real mailbox, use the SMTP settings of a provider (e.g. `smtps://user:app-password@smtp.gmail.com:465`) as a secret, never in the repository.

## Tests

- Backend `tests/reminders.test.ts` (runs on in-memory and SQLite storage): due dates for 1/3/7 days and trial ends, schedule edge cases, paused/cancelled skipped, TR/EN texts, settings API and validation, test e-mail, SMTP failure → 500 without internals, one e-mail per user, no repeats on the hourly re-run, retry after failure, nodemailer hand-off.
- `tests/contract-responses.test.ts`: every status of the three operations matches the contract.
- Frontend `src/components/notifications.test.tsx`: dialog save / validation / test e-mail / server error / Turkish, browser permission, once-per-day notifications, blocked and unsupported browsers.
- `tests/test_contract.py`: the operations are in scope and the reminder days are limited to 1, 3, 7.
