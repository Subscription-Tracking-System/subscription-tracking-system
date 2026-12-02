# Sprint 3: Backend and database test report (Baran Nayman)

Owner: Baran Nayman (QA & Test Automation Engineer). Issue: #85. Branch: `feature/85-backend-tests`,
created on top of `feature/91-local-accounts` (PR #92), which contains all Sprint 3 PRs (#61 → #87 → #89 → #90 → #92).
Contract: `api/openapi.yaml` v0.6.0.

This page records how the backend is tested, what the latest measurements are, which tests protect the database,
reminders and sign-in, and what is still open. Every number below comes from a run on 2 December 2026
(Windows, Node.js v26.14.0, npm 11.21.3, Vitest 2.1.9; the project requires Node.js 22.13 or newer).

## 1. Scope

| Item | Source | Status |
|---|---|---|
| Backend unit and API tests (Supertest) | Sprint 3 plan, QA task | Done: sections 3 and 4 |
| Coverage of at least 50% (hard requirement) | Instructor's focus | Met: 99.85% |
| Status codes 200, 400, 401, 404, 409 tested for the endpoints | Sprint 3 plan | Done: section 4 |
| NFR-PRF-01: 95% of requests under 500 ms with 1,000 subscriptions | Requirements | Met: section 5 |
| Test plan and regression notes for the database, reminders and sign-in | #85 | Section 6 and 7 |
| Regression plan for #53, #54, #55 | Sprint 3 plan | Section 8 |
| Review of the data management part of #64 (backup and restore) | #85 | Done: answered by Ece on #64, restore drill recorded on #85, section 9 |

## 2. How to run the tests

```sh
cd src/backend
npm ci
npm test                                   # all tests
npm run test:coverage                      # coverage report, written to coverage/ (open coverage/index.html)
npx vitest run tests/performance.test.ts   # NFR-PRF-01 only
```

The tests use Vitest and Supertest and live in `src/backend/tests/`. `vitest.workspace.ts` runs every test file twice:
once on in-memory storage and once on SQLite (`TEST_STORAGE=sqlite`). `createTestApp()` in `tests/helpers.ts` picks the storage.

## 3. Results

### 3.1 Test runs

| Item | Result |
|---|---|
| Test files | 10 (each runs on memory and on SQLite, so Vitest reports 20 file runs) |
| Test cases per storage | 149 (api 27, auth 17, contract-responses 1, contract 2, dashboard-service 19, database 19, features 24, ops 15, reminders 15, subscription-service 10) |
| Total test runs | 298 passed, 0 failed (149 × 2 storages) |
| Duration | about 6 seconds |

Final run after `tests/performance.test.ts` was added: 22 test file runs and 300 test runs passed (150 test cases × 2 storages), 0 failed, duration 18.7 seconds.

### 3.2 Coverage (v8)

| Metric | Result | Count |
|---|---|---|
| Statements | 99.85% | 1341 / 1343 |
| Branches | 97.37% | 669 / 687 |
| Functions | 96.65% | 202 / 209 |
| Lines | 99.85% | 1341 / 1343 |

The requirement is at least 50%. It is met by a wide margin.

| Folder | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| src | 100% | 100% | 100% | 100% |
| src/auth | 100% | 93.93% | 88.88% | 100% |
| src/db | 99.01% | 98.68% | 100% | 99.01% |
| src/domain | 100% | 100% | 100% | 100% |
| src/http | 100% | 96.27% | 97.67% | 100% |
| src/mail | 100% | 88.46% | 92.85% | 100% |
| src/rates | 100% | 100% | 100% | 100% |
| src/repository | 100% | 100% | 100% | 100% |
| src/services | 100% | 97.64% | 90.9% | 100% |

What is not covered:
- Statements: only `src/db/database.ts`, lines 14-15 (95.45% for that file).
- Lowest branch coverage: `src/mail/reminder-email.ts` (85%, lines 18, 32, 34) and `src/http/locale.ts` (87.5%, line 20).
- Lowest function coverage: `src/http/problem.ts` (75%), `src/services/insight-service.ts` (80%), `src/auth/tokens.ts` and `src/services/auth-service.ts` (83.33%).

The coverage figures were measured before `tests/performance.test.ts` was added. That test calls code which is already covered.

## 4. Contract and status code coverage

`tests/contract-responses.test.ts` runs one scenario against the API and checks two things for every response:
the operation and status are documented in `api/openapi.yaml`, and the body matches the documented schema.
At the end it fails if any documented operation and status pair was never produced. The test passes on both storages,
so all pairs below are produced.

- 18 operations and 63 operation-status pairs.
- Codes by number of operations: 200 (13), 201 (2), 202 (1), 204 (2), 400 (18), 401 (17), 404 (6), 409 (3), 429 (1).
  401 is missing only for `registerAccount`, which needs no token.
- The codes the instructor asked for (200, 400, 401, 404, 409) are all in the contract and all produced.

| Operation | Codes | What produces them in the test |
|---|---|---|
| registerAccount | 201, 400, 409 | valid sign-up; invalid e-mail and password; same e-mail again |
| login | 200, 400, 401, 429 | correct credentials; missing password; wrong password; the sixth attempt after 5 failures |
| getCurrentUser | 200, 400, 401 | valid account token; unsupported `Accept-Language`; missing token |
| listSubscriptions | 200, 400, 401 | list and `status=ACTIVE`; `status=NOPE`; missing token |
| createSubscription | 201, 400, 401, 409 | valid body; price -1; missing token; same name with different case and spaces |
| getSubscription | 200, 400, 401, 404 | existing id; unsupported `Accept-Language`; missing token; id `SUB-0` |
| updateSubscription | 200, 400, 401, 404, 409 | status change; empty body or invalid category; missing token; id `SUB-0`; name that already exists |
| deleteSubscription | 204, 400, 401, 404 | first delete; unsupported `Accept-Language`; missing token; second delete of the same id |
| getDashboardSummary | 200, 400, 401 | TRY, USD, EUR; `baseCurrency=GBP`; missing token |
| getForecast | 200, 400, 401 | default and `months=24`; `months=25`; missing token |
| simulateDashboard | 200, 400, 401, 404 | list of ids; `excludeIds` that is not a list; missing token; id `SUB-0` |
| listInsights | 200, 400, 401 | USD; `baseCurrency=GBP`; missing token |
| getBudget | 200, 400, 401, 404 | budget set; unsupported `Accept-Language`; missing token; no budget yet |
| setBudget | 200, 400, 401 | amount 100; amount 0; missing token |
| deleteBudget | 204, 400, 401, 404 | budget exists; unsupported `Accept-Language`; missing token; no budget |
| getNotificationSettings | 200, 400, 401 | saved or default settings; unsupported `Accept-Language`; missing token |
| updateNotificationSettings | 200, 400, 401 | valid settings with an e-mail; e-mail enabled without an address; missing token |
| sendTestNotification | 202, 400, 401 | address saved; no address saved; missing token |

`GET /health` is not in the contract, it is covered in `tests/ops.test.ts`.

## 5. Performance test (NFR-PRF-01)

Requirement: with 1,000 subscriptions, 95% of requests must finish in under 500 ms.
Test: `src/backend/tests/performance.test.ts`.

Method:
1. Create 1,000 subscriptions for `test-token-user-1` (prices 10 to 99, currencies TRY, USD and EUR, MONTHLY and YEARLY, categories MUSIC and VIDEO). Creation is not measured.
2. For each of 5 endpoints: 5 warm-up requests, then 100 measured requests, sent one after another.
3. Compute p50, p95 and the maximum per endpoint and over all 500 requests. The test fails if any endpoint or the overall p95 is 500 ms or more.

Results (milliseconds, limit: p95 below 500):

In-memory storage

| Endpoint | p50 | p95 | max |
|---|---|---|---|
| GET /subscriptions | 3.3 | 4.5 | 10.3 |
| GET /subscriptions/{id} | 1.5 | 2.2 | 3.1 |
| GET /dashboard/summary | 6 | 8.6 | 9.7 |
| GET /dashboard/forecast | 30.2 | 43.9 | 50.3 |
| GET /dashboard/insights | 32.1 | 37.6 | 41.3 |
| All 500 requests | 6.1 | 36.5 | 50.3 |

SQLite storage

| Endpoint | p50 | p95 | max |
|---|---|---|---|
| GET /subscriptions | 5.3 | 9.7 | 12.4 |
| GET /subscriptions/{id} | 1.5 | 1.9 | 2.2 |
| GET /dashboard/summary | 9 | 13.9 | 15.2 |
| GET /dashboard/forecast | 32.9 | 45.4 | 55.5 |
| GET /dashboard/insights | 32.9 | 40.5 | 44.4 |
| All 500 requests | 9.3 | 39.4 | 55.5 |

Conclusion: NFR-PRF-01 is met. The overall p95 is 36.5 ms (memory) and 39.4 ms (SQLite), about 12 times below the limit.
The slowest endpoints are the forecast and the insights.

A second run on 2 December 2026 (screenshot on #85) gave the same overall p95 (36.5 ms memory, 39.4 ms SQLite). The values per endpoint differ by a few milliseconds from the tables above, which is normal between runs.

Limits of this measurement:
- Supertest runs in the same process as the app, so network latency is not included.
- Requests were sent one after another, there was no parallel load.
- Only GET endpoints were measured. Creating subscriptions, sign-up and sign-in (password hashing) were not.
- All 1,000 subscriptions belong to one user.
- It ran on a developer laptop, a deployed server may be faster or slower.
- The performance test takes 10 to 14 seconds per storage mode and runs as part of `npm test` (the whole suite ran in 18.7 seconds).

## 6. Test plan: database, reminders and sign-in

For each risk: which test protects it. Test names are the ones in the test files (file and line).

### 6.1 Database (`tests/database.test.ts`)

| Risk | Test |
|---|---|
| In-memory and SQLite repositories behave differently | "repository contract" runs on both (line 27) |
| Data of one user is visible to or changed by another | "stores, reads, updates and deletes per user" (28) |
| Order of subscriptions changes | "keeps the order of creation" (42) |
| Duplicate names with different case or spaces | "enforces the unique normalized name per user" (48) |
| Price history is lost or left behind | "keeps the last price change and drops it with the subscription" (59) |
| More than one budget per user | "stores one budget per user" (71) |
| Money amounts drift because of floating point | "keeps prices exactly (no float drift through the database)" (82) |
| Data is lost when the app restarts | "keeps all data after the app restarts (persistence and recovery, #65)" (91) |
| Schema is created twice or has no version | "creates the schema once and records its version" (115) |
| An old app opens a newer database | "refuses a database made by a newer version of the app" (126) |
| Invalid values or wrong ownership reach the database | "checks values and ownership in the schema itself" (132) |
| A failed write leaves half-saved data | "rolls a failed transaction back completely" (145) |
| Health check says OK while the database is gone | "answers the health check with 503 when the database is gone" (154) |
| The server ignores `DB_PATH` | "is used by the server when DB_PATH is set" (170) |

### 6.2 Reminders (`tests/reminders.test.ts`)

| Risk | Test |
|---|---|
| Wrong days are picked | "finds payments exactly 1, 3 and 7 days ahead, as chosen" (48) |
| Monthly, yearly and month-end payments are scheduled wrongly | "follows the payment schedule: monthly repeats, yearly only in its month, the 31st on the month end" (56) |
| Free trial end is missed | "reminds about the end of a free trial and skips payments before it" (63) |
| Paused or cancelled subscriptions send reminders | "ignores paused and cancelled subscriptions" (68) |
| E-mail text, money and dates are wrongly formatted | "are written in the user's language with money and dates formatted" (74) |
| Settings API returns wrong defaults or language | "returns defaults until saved, then the saved settings in the request language" (91) |
| Bad settings are accepted | "rejects bad settings with a localized 400" (100) |
| Test e-mail goes out without an address | "sends a test e-mail to the saved address, 400 without one" (111) |
| SMTP failure leaks details | "answers a failing SMTP server with a 500 problem, without details" (120) |
| Same reminder is sent twice, or several e-mails per user | "sends one e-mail per user with the due reminders, and never the same reminder twice" (140) |
| One failed send stops everyone, or is never retried | "retries after a failed send and keeps going for other users" (161) |
| Users who switched e-mail off still get mail | "does nothing for users who switched e-mail off" (175) |
| Mail transports do not hand over the e-mail | "SMTP mailer hands the e-mail to nodemailer with the sender" (185), "log mailer writes the e-mail to the log" (195) |
| Settings stores differ between memory and SQLite | "in-memory and SQLite settings stores agree" (203) |

### 6.3 Sign-up and sign-in (`tests/auth.test.ts`)

| Risk | Test |
|---|---|
| Passwords are stored in a weak way | "are stored as salted scrypt hashes and verified in constant time" (26) |
| Tokens are unsigned or carry wrong claims | "are signed JWTs with issuer, subject and expiry" (41) |
| Tampered, foreign, expired or broken tokens are accepted | "reject altered, foreign, expired and malformed tokens" (50) |
| Weak signing secret | "need a secret of at least 32 bytes" (73) |
| Sign-up does not sign the user in | "creates an account and signs the user in at once" (79) |
| Two accounts with the same e-mail in different case | "refuses a second account with the same e-mail in any case" (89) |
| Invalid e-mail or password is accepted | "validates e-mail and password with a localized 400" (96) |
| Sign-in reveals which e-mail exists | "signs in with the right password only; unknown e-mail and wrong password look the same" (111) |
| Password guessing | "blocks an e-mail after 5 failed sign-ins for 15 minutes, then allows it again" (123) |
| One user sees another user's data | "keeps each account's data separate" (135) |
| Test tokens work on the live site | "accepts the test tokens only while they are enabled" (148) |
| Token of another server or expired token accepted | "rejects a token of another server and an expired token" (158) |
| App fails to start without a secret | "works without a configured secret (random per start)" (167) |
| Account stores differ between memory and SQLite | "in memory and in SQLite behave the same" (177), "SQLite keeps accounts in the accounts table with a user row" (188), "SQLite passes on errors other than a duplicate e-mail" (196) |
| Two sign-ups with the same e-mail at the same time | "two sign-ups with the same e-mail at the same time give one account and one 409" (203) |

## 7. Regression checklist (before merging backend changes)

1. Use Node.js 22.13 or newer. Run `npm ci` in `src/backend`.
2. `npm test`: all tests pass, on both storages.
3. `npm run test:coverage`: coverage stays above 50% (the CI step of the pipeline uses the same command).
4. `api/openapi.yaml` must be found by the tests. If the file is missing, `contract-responses.test.ts` is skipped silently and the build can look green. In Docker and CI make sure the `api/` folder is present.
5. If the contract changes, `contract-responses.test.ts` must still produce every documented operation and status.
6. After changes to the database or migrations, check `database.test.ts` (restart, schema version, rollback).
7. With `NODE_ENV=production` the test tokens must be rejected (`auth.test.ts`, line 148). `JWT_SECRET` needs at least 32 characters.
8. Run `npx vitest run tests/performance.test.ts` after changes to the dashboard, forecast, insights or list code.
9. After changes to the database schema or migrations, repeat the manual restore drill (steps in the comment on #85): create data, stop the app, copy `data.db`, change the data, copy the backup back, start the app and check that the data is back.

## 8. Regression plan for #53, #54, #55

Source of the steps: `docs/sprint-3/mvp-integration.md`, section 3. Manual check: Pelin (#84).
Viewport 390 × 844, English, in the React app (`npm run dev`) and in `prototype/index.html`.

| Issue | Problem | Fix |
|---|---|---|
| #53 | Switching language clears form data | Values are kept in state while typing, a TR/EN switch is inside the form, shown errors are translated |
| #54 | Keyboard focus escapes the dialog | The page behind is `inert` and `aria-hidden`, Tab and Shift+Tab stay inside the dialog |
| #55 | Escape does not restore focus | Escape, Cancel and the backdrop return focus to the button that opened the dialog, or to the page heading if that button is gone |

1. #53: open *Add subscription*, type `QA Spotify` and `99.99`, press the TR button inside the form. Expected: the title is in Turkish, both values stay, focus stays on TR. Clear the name and save: the error is in Turkish, switch to EN and it is in English.
2. #54: open *Add subscription*, focus *Save*, press Tab repeatedly. Expected: focus goes to the TR button at the top of the form and never reaches the page behind. Shift+Tab on the first control goes to *Save*.
3. #55: focus *Add subscription*, press Enter, then Escape. Expected: the dialog closes and focus is on *Add subscription*. For a row: focus *Delete*, Enter, Escape: focus returns to that *Delete*. Confirm a deletion: focus goes to the page heading.

Automated checks (not part of the backend tests): `src/frontend/src/components/dialogs.test.tsx`, the #53, #54 and #55 checks in `prototype/tests/prototype_check.py` and in `src/frontend/e2e/smoke_test.py`.

## 9. Open points and known limits

1. Backup and restore (#64). `docs/sprint-3/database.md`, section 5, describes it as manual steps: `sqlite3 .backup` while the app runs, copying the database file (and `-wal` / `-shm` files) while it is stopped, and restoring by placing the file at `DB_PATH`. The app has no backup command or endpoint, and no test restores a backup. The existing restart test (`database.test.ts`, line 91) checks persistence, not restore. Ece answered on #64: the manual procedure is enough for release 1 and stays a documented limitation (no automated backup, single instance), and she asked Mona for a backup and restore section in `deployment.md`. A restore drill was done by hand on the night of 2 to 3 December 2026 and recorded on #85: two subscriptions were created, the app was stopped, `data.db` was copied, one subscription was deleted, the backup was copied back, and after the restart both subscriptions were back. The drill ran on Windows with Node.js (not in Docker) and only with the "app stopped" method, because the `sqlite3` program is not installed on that machine. Mona's commit `fix(docker,ci): install and verify sqlite3 CLI in runtime image (#64)` is on #64, its content was not reviewed in this task. An automated backup and restore test is optional and was not added.
2. Performance test limits are listed in section 5.
3. `npm ci` reported 11 vulnerabilities in dependencies (6 moderate, 1 high, 4 critical) and a warning about install scripts of two `esbuild` versions. They were not changed in this task.
4. Manual verification of the features and of #53, #54, #55 in the browser is outside this report (Pelin, #84).

## 10. Evidence

Screenshots and notes are attached to issue #85: the coverage report in the browser, the terminal output with the test summary and the coverage table,
the performance test output, and the restore drill (steps, results and a screenshot of the list after the restore).