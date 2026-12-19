# Sprint 3: Backend and database test report (Baran Nayman)

Owner: Baran Nayman (QA & Test Automation Engineer). Issues: #85 and #145.
This report and `tests/performance.test.ts` were first merged by PR #97 into `feature/91-local-accounts` (PR #92 and the Sprint 3 PRs
#61 → #87 → #89 → #90 before it). PR #92 reached `develop` before PR #97, so both files were missing from `develop`; #145 brings them there.
Contract: `api/openapi.yaml` v0.7.0 (it includes the password reset operations of PR #139).

Sprint 4 update: sections 1 to 10 are the Sprint 3 record of 13 December 2026 and are kept as written. Section 11 gives the final counts and coverage on the release candidate `develop` at 98093f347c820b0c231f297715200a120cc7fc19 (Vitest 5.1.2, 348 test runs). The formal Sprint 4 result is `docs/final/integration-test-report.md`.

This page records how the backend is tested, what the latest measurements are, which tests protect the database,
reminders, sign-in and password reset, and what is still open. Every number in sections 3 to 5 comes from a run on 13 December 2026
at the head of `develop` (fe3e0c6, with PR #139) plus the two files of #145 (Linux, Node.js 22.23.5, Vitest 2.1.9; the project requires
Node.js 22.13 or newer). The first measurements of 2 December 2026 (Windows, Node.js v26.14.0, on `feature/91-local-accounts`: 300 test
runs, coverage 99.85%, overall p95 36.5 ms and 39.4 ms) led to the same conclusions. The restore drill in section 9 was done on Windows.

## 1. Scope

| Item | Source | Status |
|---|---|---|
| Backend unit and API tests (Supertest) | Sprint 3 plan, QA task | Done: sections 3 and 4 |
| Coverage of at least 50% (hard requirement) | Instructor's focus | Met: 99.86% |
| Status codes 200, 400, 401, 404, 409 tested for the endpoints | Sprint 3 plan | Done: section 4 |
| NFR-PRF-01: 95% of requests under 500 ms with 1,000 subscriptions | Requirements | Met: section 5 |
| Test plan and regression notes for the database, reminders and sign-in | #85 | Section 6 and 7 |
| Regression plan for #53, #54, #55 | Sprint 3 plan | Section 8 |
| Independent backend QA of PR #139 (password reset) | Sprint 3 review | Done: section 6.4 and section 9 |
| Review of the data management part of #64 (backup and restore) | #85 | Done: answered by Ece on #64, restore drill recorded on #85, section 9 |

## 2. How to run the tests

```sh
cd src/backend
npm ci
npm test                                   # all tests
npm run test:coverage                      # coverage report, written to coverage/ (open coverage/index.html)
npx vitest run tests/performance.test.ts   # NFR-PRF-01 only
```

The tests use Vitest and Supertest and live in `src/backend/tests/`. `vitest.config.ts` (two Vitest projects, `memory` and `sqlite`) runs every test file twice (in Sprint 3 this was done by `vitest.workspace.ts`, which PR #178 removed):
once on in-memory storage and once on SQLite (`TEST_STORAGE=sqlite`). `createTestApp()` in `tests/helpers.ts` picks the storage.

## 3. Results

### 3.1 Test runs

| Item | Result |
|---|---|
| Test files | 12 (each runs on memory and on SQLite, so Vitest reports 24 file runs) |
| Test cases per storage | 163 (api 27, auth 17, contract-responses 1, contract 2, dashboard-service 19, database 19, features 26, ops 15, password-reset 11, performance 1, reminders 15, subscription-service 10) |
| Total test runs | 326 passed, 0 failed (163 × 2 storages) |
| Duration | 17 to 34 seconds depending on the machine (the performance test is about 15 of them) |

The suite has 324 test runs of the team plus the 2 runs of `tests/performance.test.ts`. The type check (`npm run build`) is clean.

### 3.2 Coverage (v8)

| Metric | Result | Count |
|---|---|---|
| Statements | 99.86% | 1516 / 1518 |
| Branches | 97.7% | 767 / 785 |
| Functions | 96.56% | 225 / 233 |
| Lines | 99.86% | 1516 / 1518 |

The requirement is at least 50%. It is met by a wide margin.

A second run of the same code on Windows (13 December 2026, the machine used to prepare the #145 pull request) gave the same test counts (24 files, 326 tests passed) and the same statements and lines (99.86%), with branches 97.57% and functions 96.5%. These two values differ slightly from the Linux run because the operating system changes a few code paths.

| Folder | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| src | 100% | 100% | 100% | 100% |
| src/auth | 100% | 94.59% | 90% | 100% |
| src/db | 99.12% | 98.81% | 100% | 99.12% |
| src/domain | 100% | 100% | 100% | 100% |
| src/http | 100% | 96.34% | 95.65% | 100% |
| src/mail | 100% | 90.32% | 94.12% | 100% |
| src/rates | 100% | 100% | 100% | 100% |
| src/repository | 100% | 100% | 100% | 100% |
| src/services | 100% | 98.51% | 91.84% | 100% |

What is not covered:
- Statements: only `src/db/database.ts`, lines 14-15 (95.45% for that file).
- Lowest branch coverage: `src/mail/reminder-email.ts` (85%) and `src/http/locale.ts` (87.5%, line 20).
- Lowest function coverage: `src/http/problem.ts` (75%) and `src/services/insight-service.ts` (80%).

The coverage figures come from the full suite, including the performance test.

## 4. Contract and status code coverage

`tests/contract-responses.test.ts` runs one scenario against the API and checks two things for every response:
the operation and status are documented in `api/openapi.yaml`, and the body matches the documented schema.
At the end it fails if any documented operation and status pair was never produced. The test passes on both storages,
so all pairs below are produced.

- 20 operations and 68 operation-status pairs.
- Codes by number of operations: 200 (14), 201 (2), 202 (2), 204 (2), 400 (20), 401 (17), 404 (6), 409 (3), 429 (1), 500 (1).
  401 is missing for `registerAccount`, `requestPasswordReset` and `resetPassword`, which need no token.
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
| sendTestNotification | 202, 400, 401, 500 | address saved; no address saved; missing token; a mail server that refuses the e-mail |
| requestPasswordReset | 202, 400 | known address (Turkish language); invalid address `nope` |
| resetPassword | 200, 400 | valid link and new password; the same link used again (Turkish language); too short token and password |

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
| GET /subscriptions | 2.6 | 3.4 | 5.8 |
| GET /subscriptions/{id} | 1 | 1.3 | 2.9 |
| GET /dashboard/summary | 4.7 | 6.1 | 8.8 |
| GET /dashboard/forecast | 25 | 34.5 | 47.7 |
| GET /dashboard/insights | 28.7 | 32.5 | 40.5 |
| All 500 requests | 4.7 | 30.9 | 47.7 |

SQLite storage

| Endpoint | p50 | p95 | max |
|---|---|---|---|
| GET /subscriptions | 4.7 | 7.1 | 10.1 |
| GET /subscriptions/{id} | 1 | 1.4 | 2.7 |
| GET /dashboard/summary | 7.4 | 10.2 | 11.9 |
| GET /dashboard/forecast | 28.4 | 34.8 | 48.7 |
| GET /dashboard/insights | 30.6 | 36.1 | 46.3 |
| All 500 requests | 7.4 | 33.2 | 48.7 |

Conclusion: NFR-PRF-01 is met. The overall p95 is 30.9 ms (memory) and 33.2 ms (SQLite), about 15 times below the limit.
The slowest endpoints are the forecast and the insights.

The first run of 2 December 2026 on Windows (`feature/91-local-accounts`, screenshot on #85) gave an overall p95 of 36.5 ms (memory) and 39.4 ms (SQLite). Repeated runs on 13 December 2026 gave 30.9 to 42.3 ms, always far below the limit. The values per endpoint change by a few milliseconds between runs, which is normal. The same Windows run of 13 December 2026 gave an overall p95 of 49.8 ms (memory) and 52.2 ms (SQLite), and about 132 ms while the coverage tool was running. This is slower than the cloud machine but still about 10 times below the limit.

Limits of this measurement:
- Supertest runs in the same process as the app, so network latency is not included.
- Requests were sent one after another, there was no parallel load.
- Only GET endpoints were measured. Creating subscriptions, sign-up and sign-in (password hashing) were not.
- All 1,000 subscriptions belong to one user.
- It ran on a developer laptop (2 December) and on a cloud Linux machine (13 December), a deployed server may be faster or slower.
- The performance test takes about 7 to 9 seconds per storage mode and runs as part of `npm test`.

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

### 6.4 Password reset (`tests/password-reset.test.ts`, PR #139)

| Risk | Test |
|---|---|
| The answer shows which addresses have an account | "answers 202 with no body whether or not the address has an account, and e-mails only real accounts" (28) |
| Reset e-mails are not limited or need a token | "needs no token, validates the address and limits e-mails per address" (44) |
| Old password or old sessions keep working after a reset | "sets the new password, signs in, and the old password and old sessions stop working" (68) |
| A link works twice, never expires or older links survive | "a link works once, expires after 30 minutes, and older links stop working after a reset" (83) |
| Bad token or weak password is accepted | "validates the body: a token string and a new password of 8 to 128 characters" (99) |
| The database leaks usable links | "the database keeps only the SHA-256 of the token, never the token itself" (113) |
| A session made in the same second as the reset survives | "rejects a session issued earlier in the same second, while the new session and a sign-in in that second work" (133) |
| Two links used at the same moment both set a password | "lets only one of two links used at the same moment set a password" (148) |
| A. A second reset in the same second leaves the first reset's session valid | "A: a second reset in the same second ends the session the first reset gave out" (189) |
| C. A link requested while the password is hashed survives the reset | "C: a link requested while the new password is being hashed does not outlive the reset" (206) |
| E. A sign-in with the old password that overlaps a reset leaves a working session | "E: a sign-in with the old password that overlaps a reset never leaves a working session" (216, runs 12 times) |

The last three tests come from my independent backend QA of PR #139 (findings A, C and E, section 9). They failed on `d27d61b` and pass on `54eface`.

## 7. Regression checklist (before merging backend changes)

1. Use Node.js 22.13 or newer. Run `npm ci` in `src/backend`.
2. `npm test`: all tests pass, on both storages.
3. `npm run test:coverage`: coverage stays above 50% (the CI step of the pipeline uses the same command).
4. `api/openapi.yaml` must be found by the tests. If the file is missing, `contract-responses.test.ts` is skipped silently and the build can look green. In Docker and CI make sure the `api/` folder is present.
5. If the contract changes, `contract-responses.test.ts` must still produce every documented operation and status.
6. After changes to the database or migrations, check `database.test.ts` (restart, schema version, rollback).
7. With `NODE_ENV=production` the test tokens must be rejected (`auth.test.ts`, line 148). `JWT_SECRET` needs at least 32 characters.
8. Run `npx vitest run tests/performance.test.ts` after changes to the dashboard, forecast, insights or list code.
9. After changes to sign-in, sessions or password reset, run `npx vitest run tests/password-reset.test.ts` (the timing tests A, C and E are in it).
10. After changes to the database schema or migrations, repeat the manual restore drill (steps in the comment on #85): create data, stop the app, copy `data.db`, change the data, copy the backup back, start the app and check that the data is back.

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
3. `npm ci` reported 11 vulnerabilities in dependencies (6 moderate, 1 high, 4 critical) and a warning about install scripts of two `esbuild` versions. `npm audit --omit=dev` finds 0 in the production dependencies, so they are in development tools only. They were not changed in this task. Sprint 4 update: PR #178 moved the test tools to Vitest 5, and `npm ci` in `src/backend` now reports 0 vulnerabilities (section 11).
4. Manual verification of the features and of #53, #54, #55 in the browser is outside this report (Pelin, #84).
5. Independent backend QA of PR #139 (password reset), commit `d27d61b`: five findings. A (two resets in the same second leave the first session valid), C (a link requested while the password is hashed survives the reset) and E (a sign-in with the old password that overlaps a reset gives a surviving session, timing dependent) were confirmed. B (two resets at the same moment) was not confirmed, only one is accepted. D (the reset steps are separate operations) is accepted: a failed save uses up the link, nothing is half-changed. Furkan fixed A, C and E in `54eface`, and I ran the QA tests again on that commit: all pass, the full backend suite passes, and no backend finding is open.

## 10. Evidence

Screenshots and notes are attached to issue #85: the coverage report in the browser, the terminal output with the test summary and the coverage table,
the performance test output, and the restore drill (steps, results and a screenshot of the list after the restore).

## 11. Sprint 4 update: final counts on the release candidate

Status: final. The numbers below were measured on the release candidate `develop` at 98093f347c820b0c231f297715200a120cc7fc19 (merge of PR #194, which contains PR #195) on 19 December 2026 between 23:22 and 23:35 (Windows 11, Node.js v26.14.0, Vitest 5.1.2) and confirmed by the GitHub CI run "App CI" number 224 on Linux (backend job: 26 of 26 files, 348 of 348 tests, same coverage values). Sections 3 to 5 stay as the Sprint 3 record (13 December 2026, Vitest 2.1.9). Commands run in `src/backend`: `npm ci` (0 vulnerabilities), `npm test`, `npm run test:coverage`, `npm run build`; all exit code 0, on the memory and the SQLite storage. Nothing under `src/backend` changed after 07e5d12 (the earlier measurement of 19 December); the numbers are the same.

### 11.1 Counts compared with Sprint 3

| Item | Sprint 3 (13 December, sections 3 to 5) | Release candidate 98093f3 (19 December) |
|---|---|---|
| Test files | 12 | 13 |
| File runs on the two storages | 24 | 26 |
| Test cases per storage | 163 | 174 |
| Total test runs | 326 passed | 348 passed, 0 failed |
| Type check and build (`npm run build`) | clean | exit code 0 |
| Vulnerabilities reported by `npm ci` | 11 in development tools | 0 (after PR #178) |
| Duration of `npm test` | 17 to 34 s | 16.7 s (Windows), 30.4 s with coverage on Windows |

The 11 new test cases per storage were all added on 13 December 2026, at the end of Sprint 3, after the counts in sections 3 to 5 were taken: `password-reset-qa.test.ts` (9, PR #162, section 11.3), one more case in `auth.test.ts` (17 to 18) and one more in `ops.test.ts` (15 to 16). No backend test was added in Sprint 4. Test cases per file now: api 27, auth 18, contract-responses 1, contract 2, dashboard-service 19, database 19, features 26, ops 16, password-reset 11, password-reset-qa 9, performance 1, reminders 15, subscription-service 10.


Backend files changed since Sprint 3 by the Sprint 4 pull requests: only `package.json`, `package-lock.json`, `vitest.config.ts` and the removed `vitest.workspace.ts` (PR #178). The Sprint 4 UI fixes (#173 to #176) change nothing under `src/backend`.

### 11.2 Coverage (v8, Vitest 5.1.2)

| Metric | Sprint 3 (Vitest 2.1.9) | Release candidate 98093f3 (Vitest 5.1.2) |
|---|---|---|
| Statements | 99.86% | 98.14% |
| Branches | 97.7% | 95.2% |
| Functions | 96.56% | 96.93% |
| Lines | 99.86% | 99.75% |

The requirement is at least 50% and the target is 95% or more. Both are met. Vitest 5 counts coverage in a different way from Vitest 2, so the two columns cannot be compared one to one; no test was removed. The only uncovered lines are `src/db/database.ts` line 14 and `src/mail/reminder-email.ts` line 12.

| Folder | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| src | 100% | 100% | 100% | 100% |
| src/auth | 98% | 91.17% | 91.66% | 100% |
| src/db | 99.15% | 100% | 100% | 98.98% |
| src/domain | 100% | 100% | 100% | 100% |
| src/http | 97.05% | 95.37% | 97.18% | 100% |
| src/mail | 96.55% | 73.68% | 94.11% | 96.42% |
| src/rates | 100% | 100% | 100% | 100% |
| src/repository | 98.92% | 94.59% | 100% | 100% |
| src/services | 97.92% | 94.23% | 92.85% | 100% |

The lowest branch coverage is in `src/mail` (73.68%, `reminder-email.ts`). The module builds the reminder e-mail text; all lines but line 12 are executed.

### 11.3 Password reset QA tests (`tests/password-reset-qa.test.ts`, PR #162)

The file holds the 9 tests of my independent backend QA of PR #139 (findings A to E of section 9). All of them pass on both storages.

| Finding | Tests |
|---|---|
| A. Two resets in the same second | 3 (first session rejected after the second reset; the same inside the second; control with different seconds) |
| B. Two resets at the same moment | 2 (same link twice; two different links) |
| C. A link created while the password is hashed | 1 |
| D. The reset steps are separate operations | 2 (a failed update leaves no half-applied state; the used-up link is recorded as an availability limit) |
| E. A sign-in with the old password that overlaps a reset | 1 |

### 11.4 Performance (NFR-PRF-01)

| Run | Storage | Overall p50 (ms) | Overall p95 (ms) | Max (ms) |
|---|---|---|---|---|
| `npm test`, Windows, release candidate 98093f3, 19 December (final) | memory | 6.5 | 30.3 | 41.4 |
| `npm test`, Windows, release candidate 98093f3, 19 December (final) | SQLite | 8.2 | 31.6 | 44.6 |
| `npm test`, Windows, `develop` at 07e5d12, 19 December (earlier) | memory | 6.8 | 42.0 | 65.8 |
| `npm test`, Windows, `develop` at 07e5d12, 19 December (earlier) | SQLite | 11.4 | 45.6 | 54.2 |
| CI backend job with coverage, Linux, run 185 (earlier) | memory | 11.6 | 64.4 | 94.1 |
| CI backend job with coverage, Linux, run 185 (earlier) | SQLite | 9.8 | 57.7 | 74.2 |

The limit is p95 below 500 ms. The result is at least 7 times below the limit in every run; on the release candidate the highest p95 is 31.6 ms.

### 11.5 Regression status and CI evidence

1. The Sprint 4 bugs #155, #156, #160 and #161, and the later findings #193 (PR #194) and the second fix for #160 (PR #195), are browser bugs. All their fixes are merged and are in the release candidate. Their regression tests are frontend tests, listed in `docs/final/integration-test-report.md` (section 9.2); the frontend job of App CI run 224 passed with 286 tests. The backend suite is unchanged and green. #188 (#187, P3 wording) is not part of the release candidate; it is not a release blocker.
2. Docker persistence across a container restart is proven on the release candidate by the Docker job of App CI run 224 and by Compose smoke run 38 (data survives a restart of the app container and `docker compose down` / `up` with the volume kept); see section 11 of the integration test report.
3. The backend regression checklist of section 7 stays valid. Step 1 now means Vitest 5; step 8 and step 9 use the same commands.
4. CI evidence for the release candidate (all green): App CI run 224 (https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/50533865648; artifacts `backend-coverage-report` 197 KB and `frontend-coverage-report` 290 KB), Compose smoke run 38 (https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/50533865651), Contract CI run 432 and E2E smoke run 144.
5. A first attempt of `npm run test:coverage` at about 23:29 was cut off after a few seconds (exit code -1) because extra commands were pasted into the console while it ran; no test failed. It was repeated alone and passed; the numbers above are from the repeated run.
