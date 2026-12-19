# Payment reminders by e-mail and browser notification (#69)

Sprint 3 scope addition, feature 3 ("payment calendar and reminders"). Owner of the integration: Furkan Uğurlu.
Contract: `api/openapi.yaml` v0.5.0, tag **Notifications** (additive; no existing operation changed).

## What the user gets

| Channel | Where it is set | When it fires |
|---|---|---|
| E-mail | Bell button in the header → **Reminders** dialog: address, "Remind me by e-mail", 1 / 3 / 7 days before | The server checks every `REMINDER_INTERVAL_MINUTES` (default 60) and sends one e-mail per user with every payment or free-trial end that is exactly 1, 3 or 7 days away |
| Browser notification | Same dialog: "Show browser notifications on this device" (asks the browser for permission); **"Send a test notification"** shows one at once | While the app is open in that browser, once per item and day |

- Only **ACTIVE** subscriptions are reminded. While a free trial runs, the trial end is reminded instead of the payments before it.
- The payment dates come from the same schedule as the calendar and forecast (`src/backend/src/domain/schedule.ts`): monthly repeats, yearly in its month, the 31st on the last day of shorter months.
- E-mails are in the language the settings were saved in (TR or EN), with amounts and dates formatted for that language.
- A reminder is never sent twice: each sent one is stored in `sent_reminders` (user, subscription, kind, due date, days before). If the mail server fails, nothing is marked sent and the next run tries again; other users are not affected.
- **#156 (Sprint 4): closed permission prompt.** If the browser's prompt is closed without a choice, permission stays `default`. "Send a test notification" then says "Notifications were not allowed yet. Try again and choose Allow when the browser asks." (TR: "Bildirimlere henüz izin verilmedi…") and keeps the button. The blocked / site-settings text is only for a `denied` permission. Tests: `src/components/dismissed-permission-prompt.test.tsx`.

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

## Browser notifications on phones (MVP validation, 13 December)

The Product Owner's validation on a phone saw no browser notification. Two reasons:

1. **Nothing was due that day.** A notification appears only for a payment or trial end exactly 1, 3 or 7 days
   away (the days chosen in the dialog). The test data had a payment 12 days away and one in 2027.
2. **A real defect on Android Chrome.** The app showed notifications with `new Notification()`. Android Chrome does
   not allow that from a page ("Illegal constructor"); it only shows notifications through a service worker. So
   nothing could ever appear on Android phones.

Fix:
- `src/frontend/public/sw.js`: a minimal service worker, registered by the production build. It only shows
  notifications and focuses (or opens) the app when one is clicked. It caches nothing and does not handle network
  requests, so the app always loads fresh after a deploy. The server sends it with `Cache-Control: no-cache`.
- `src/lib/browserNotify.ts`: desktop browsers still use `new Notification()` (unchanged). When the browser refuses
  it, the notification goes through the service worker.
- **"Send a test notification"** in the Reminders dialog asks for permission if needed and shows one notification
  immediately, so it can be checked on any device without waiting for a due payment. If the browser does not show
  it, the dialog says so. iPhone: Safari shows notifications only for an app added to the Home Screen (iOS 16.4+).
- **#155 (Sprint 4): late error after the test notification.** A browser can create the notification and report an
  `error` event afterwards (for example when the system blocks it). The dialog then replaces "A test notification was
  sent" with "This browser did not show the notification." Only the latest test attempt can change the message. Tests:
  `src/components/test-notification-late-error.test.tsx`.

**#154 (Pelin, P1): only delivered notifications are remembered.** A notification is marked as shown for the day
(`sts.notify.shown`) only after the browser accepted it: `new Notification()` did not throw, or the service worker's
`showNotification` resolved. A refused or later failing delivery is not marked, so the next run on the same day (for
example after a reload) tries it again; a page notification that reports an `error` event after it was shown is
forgotten as well. A delivered reminder is still shown only once a day, also when two runs happen at the same time.

**#160 (Sprint 4): two tabs of the same browser.** The guard above only covered one page, so two open tabs could
both submit the same reminder to the service worker. Each delivery now runs under a Web Locks API lock named after
the reminder and day (`sts-notify:<key>`, `ifAvailable`). A tab that finds the lock taken skips the item; the
delivering tab marks it before it releases the lock, and the next tab re-reads the marks first. A failed delivery
stays unmarked, so the next run in any tab retries it. Without the API (older browsers) the page-local rule still
applies. Tests: `src/lib/notify-across-tabs.test.ts` (two copies of the module share one storage and lock manager).

**#160 retest (Sprint 4): account switch.** When one tab signs in with another account, the shared session switches
the other tabs too, and all of them evaluate the new account's reminders. In Chrome each tab keeps its own copy of
localStorage and a write reaches the other tabs a little later, so the tab that took the lock next could still read
a map without the mark and show the reminder again (8 of 10 trials on 07e5d12). Delivered reminders are now also
recorded in IndexedDB (`src/lib/sharedMarks.ts`, database `sts-notify`), which every tab reads in the same state:
under the lock a tab checks that record first, and the delivering tab writes it (and waits for the write to commit)
before it releases the lock. The localStorage map is kept as before; a failed delivery is removed from both, so it is
still retried. Without IndexedDB the earlier behaviour applies. Tests: `src/lib/notify-account-switch.test.ts`;
in Chromium the QA account-switch suite (`browser_cases.py --suite account-switch`, PR #184) passed 70 of 70 trials.

## Tests

- Backend `tests/reminders.test.ts` (runs on in-memory and SQLite storage): due dates for 1/3/7 days and trial ends, schedule edge cases, paused/cancelled skipped, TR/EN texts, settings API and validation, test e-mail, SMTP failure → 500 without internals, one e-mail per user, no repeats on the hourly re-run, retry after failure, nodemailer hand-off.
- `tests/contract-responses.test.ts`: every status of the three operations matches the contract.
- Frontend `src/components/notifications.test.tsx`: dialog save / validation / test e-mail / server error / Turkish, browser permission, once-per-day notifications, blocked and unsupported browsers; Android-like browser (constructor refused) shows due reminders and the test notification through the service worker; desktop keeps `new Notification()`. #154: rejected delivery → retried the same day, same-day dedup after success (also two runs at once), delayed worker failure and late page `error` event.
- Backend `tests/ops.test.ts`: `/sw.js` is served as JavaScript with `Cache-Control: no-cache`.
- `tests/test_contract.py`: the operations are in scope and the reminder days are limited to 1, 3, 7.
