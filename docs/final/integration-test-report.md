# Automated Integration Test Report: Backend, Database and API (Sprint 4)

Owner: Baran Nayman (QA & Test Automation Engineer). Sprint 4 task: Backend / DB QA.
Status: **DRAFT.** The baseline run on `main` (07731e7) is complete. The final run on the final candidate, the regression results for the Sprint 4 bugs and the Docker persistence proof are marked "pending" and are filled in when the fixes and the Docker environment are merged.

This report records how the backend, the database and the API contract are tested together, what the latest measurements are, which Sprint 3 and Sprint 4 bugs are protected by regression tests, and what is still open. The page `docs/sprint-3/backend-test-report.md` keeps the detailed test plan and the Sprint 3 history; this report is the formal Sprint 4 result.

## 1. Scope

| Area | In this report | Where |
|---|---|---|
| API endpoints (20 operations of `api/openapi.yaml` v0.7.0) | Yes | Sections 5, 6 and 7 |
| Sign-up, sign-in, sessions | Yes | Section 6 |
| Password reset | Yes | Section 6 |
| Reminders and e-mail notifications (backend side) | Yes | Section 6 |
| Database persistence and migrations (SQLite) | Yes | Section 6 |
| Contract tests against the OpenAPI document | Yes | Section 7 |
| Error cases (400, 401, 404, 409, 429, 500) | Yes | Section 8 |
| Regression tests for #155, #156, #160 (and #161) | Yes. The four fixes are frontend only; the report lists their frontend regression tests and shows that the backend is unchanged | Section 9 |
| Performance (NFR-PRF-01) | Yes | Section 10 |
| Docker container persistence across a restart | Pending (with Mona) | Section 11 |
| Frontend, browser and end-to-end tests | No | Pelin's report: `docs/final/e2e-test-report.md` |

## 2. Test environment

| Item | Baseline run (16 December 2026) |
|---|---|
| Commit under test | `main` at 07731e7 ("docs: add jury product demo script draft"). Since the tag Sprint-3 only documents changed, so the backend code is the one of the tag |
| Machine | Windows 11 (version 26H2, build 26300.10251) laptop of the QA engineer (PowerShell 5.1) |
| Node.js | v26.14.0 (the project requires 22.13 or newer) |
| Test tools | Vitest 2.1.9, Supertest, v8 coverage |
| Storage | Every test file runs twice: on in-memory storage and on SQLite (Node.js built-in SQLite, in-memory database) |
| Mail | A fake mailer in the tests; no real SMTP server is used |
| Final candidate | pending: commit hash and date are added when the Sprint 4 fixes are merged |

## 3. Why these are integration tests

Most backend tests call the real application over HTTP with Supertest: the request goes through the whole chain (locale, authentication filter, validation, controller, service, repository, database) and the answer is checked with its status code, headers and body. The same tests run on two storage implementations, so the SQL schema and the in-memory store are held to the same behaviour. The contract tests then compare real answers with the OpenAPI document.

| Level | Test files | What they protect |
|---|---|---|
| API integration (HTTP, real wiring) | api, auth, features, ops, reminders, password-reset, password-reset-qa, contract-responses | Whole requests with the user-visible behaviour |
| Database integration | database | SQLite schema, restart persistence, migrations, transactions, health check |
| Contract | contract, contract-responses | The OpenAPI document and the answers of every operation |
| Service and domain (unit level) | dashboard-service, subscription-service | Money rounding, schedules, repository rules |
| Performance | performance | NFR-PRF-01 with 1,000 subscriptions |

## 4. How to run

```sh
cd src/backend
npm ci
npm test                                   # all tests, memory and SQLite
npm run build                              # type check (tsc); must end without errors
npm run test:coverage                      # coverage report in coverage/
npx vitest run tests/performance.test.ts   # NFR-PRF-01 only
```

## 5. Results of the baseline run

Measured on 16 December 2026 between 22:46 and 22:51 (UTC+3), on `main` at 07731e7.

| Item | Result |
|---|---|
| Test files | 13 (each runs on memory and on SQLite, so Vitest reports 26 file runs) |
| Test cases per storage | 174 |
| Total test runs | **348 passed, 0 failed** (174 × 2 storages) |
| Duration | 21.5 s for `npm test`, 32.4 s with coverage |
| Type check (`npm run build`) | Passed (exit code 0) |

Test cases per file (each file runs on both storages):

| File | Cases | Area |
|---|---|---|
| api.test.ts | 27 | Subscriptions API, localized errors, dashboard summary |
| auth.test.ts | 18 | Passwords, session tokens, sign-up and sign-in, account stores |
| contract-responses.test.ts | 1 | Every operation answers as the OpenAPI document says |
| contract.test.ts | 2 | The document is valid OpenAPI 3.1 and exposes the operations the UI needs |
| dashboard-service.test.ts | 19 | Monthly equivalent, exact money rounding, exchange rates |
| database.test.ts | 19 | Repositories, SQLite persistence, schema version, transactions, health check |
| features.test.ts | 26 | Categories, free trials, schedule, forecast, budget, simulator, savings assistant |
| ops.test.ts | 16 | Health check, security headers, CORS, serving the UI, configuration, unexpected errors |
| password-reset.test.ts | 11 | Forgot password, reset password, edge cases and timing windows (PR #139) |
| password-reset-qa.test.ts | 9 | Independent QA tests for the findings A to E of #139 |
| performance.test.ts | 1 | NFR-PRF-01 |
| reminders.test.ts | 15 | Due reminders, reminder e-mails, settings API, reminder run, mail transports |
| subscription-service.test.ts | 10 | Name rules, repository rules, service errors |
| Total per storage | 174 | |

### 5.1 Coverage (v8)

| Metric | Result |
|---|---|
| Statements | 99.86% |
| Branches | 97.58% |
| Functions | 96.52% |
| Lines | 99.86% |

The requirement is at least 50% and the target is 95% or more. Both are met. The only uncovered lines are `src/db/database.ts` lines 14 and 15.

| Folder | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| src (app, config, errors, messages, types) | 100 | 100 | 100 | 100 |
| src/auth | 100 | 94.59 | 90 | 100 |
| src/db | 99.11 | 98.8 | 100 | 99.11 |
| src/domain | 100 | 100 | 100 | 100 |
| src/http | 100 | 96.38 | 95.65 | 100 |
| src/mail | 100 | 89.65 | 93.33 | 100 |
| src/rates | 100 | 100 | 100 | 100 |
| src/repository | 100 | 98.66 | 100 | 100 |
| src/services | 100 | 98.52 | 91.83 | 100 |

## 6. Coverage of the requested areas

| Area | Test files | Cases that protect it | Result |
|---|---|---|---|
| API endpoints | api, features, dashboard-service, subscription-service | Create, read, update and delete; duplicate name; user isolation; dashboard summary; forecast; simulator; budget; insights | Passed |
| Authentication | auth | Salted scrypt password hashes; signed session tokens; altered, foreign and expired tokens; sign-up, sign-in; same answer for unknown e-mail and wrong password; 5 failed sign-ins block an e-mail for 15 minutes; two sign-ups at the same moment give one account and one 409; a token of a missing account is rejected (#146, PR #147) | Passed |
| Password reset | password-reset, password-reset-qa | 202 without a body for every address; one e-mail per address limit; link works once and expires after 30 minutes; older links stop working; only the SHA-256 of the token is stored; same-second sessions (A); two links at the same moment (B); link created while hashing (C); failed update leaves no half-applied state (D); overlapping old-password sign-in (E) | Passed |
| Reminders and notifications | reminders | Due reminders 1, 3 and 7 days ahead; schedule rules; free trial end; paused and cancelled are ignored; localized e-mails; settings API; test e-mail; failing SMTP gives a 500 problem without details; one e-mail per user and the same reminder never twice; retry after a failed send | Passed |
| Database persistence | database | Data stays after the app is restarted inside the test (#65; the restart of a real Docker container is in section 11); values and ownership are checked by the schema; a failed transaction rolls back completely; exact prices without float drift; health check answers 503 when the database is gone | Passed |
| Migrations | database | The schema is created once and its version is recorded; a database made by a newer version of the app is refused | Passed |
| Contract | contract, contract-responses | See section 7 | Passed |
| Operations | ops | Health check without token; security headers; CORS; the UI served from the API; unexpected errors become a localized 500 without internals; environment configuration | Passed |

## 7. Contract tests

The contract is `api/openapi.yaml` version 0.7.0: 20 operations and 68 documented status code and operation pairs.

| Status code | Pairs | | Status code | Pairs |
|---|---|---|---|---|
| 200 | 14 | | 401 | 17 |
| 201 | 2 | | 404 | 6 |
| 202 | 2 | | 409 | 3 |
| 204 | 2 | | 429 | 1 |
| 400 | 20 | | 500 | 1 |

`contract.test.ts` checks that the document is valid OpenAPI 3.1 and exposes the operations the UI relies on. `contract-responses.test.ts` calls every operation with a success case and with its error cases and validates each real response against the schema of the document. The contract tests are skipped silently if `api/openapi.yaml` is missing, so the file must stay in the repository.

## 8. Error cases

| Code | Cases tested (examples) |
|---|---|
| 400 | Unknown field, bad billing cycle, date without time zone, unsupported currency, malformed JSON, oversized body, bad e-mail or password, bad settings, bad reset token or password length, unsupported locale |
| 401 | Missing token, unknown token, altered, foreign or expired token, token of a missing account, old session after a reset |
| 404 | Unknown subscription, another user's subscription (same answer), budget not set |
| 409 | Duplicate subscription name (trim and case-insensitive), same e-mail registered twice |
| 429 | Too many failed sign-ins for one e-mail (`POST /auth/login`, blocked for 15 minutes, answer `TOO_MANY_ATTEMPTS`) |
| 500 | Failing SMTP server on the test e-mail; unexpected errors become a localized problem without internals |
| 503 | Health check when the database is gone |

All errors are `application/problem+json` with a stable `code` and a localized title and detail (English and Turkish).

## 9. Regression tests

### 9.1 Earlier bugs that are protected

| Bug | Protected by |
|---|---|
| Rounding error found in Sprint 3 (a total whose parts add up to .xx5) | dashboard-service: exact rational arithmetic on 3,000 random portfolios and the .xx5 case |
| #139 findings A, C, E (password reset timing) | password-reset and password-reset-qa (both storages) |
| #146 / PR #147 (session of an account that no longer exists) | auth: "rejects a valid token whose account no longer exists" |
| #145 (QA artifacts missing on develop) | `performance.test.ts` and the backend test report are on `develop` and `main` |

### 9.2 Sprint 4 bugs #155, #156, #160, #161

All four bugs are fixed in the browser code only (`browserNotify.ts`, `NotificationsDialog.tsx`, `styles.css`, i18n texts). The fixes are in the open pull requests #173 (#155), #174 (#156), #175 (#160) and #176 (#161), all into `develop`. No file in `src/backend` is changed by them. #155 and #160 happen only in the browser (Notification API, service worker, locks between tabs), so a backend test cannot reproduce them. Each fix has its own frontend regression test that fails on the old code.

| Bug | Layer | Regression test (frontend, from the fix) | Backend impact | Status |
|---|---|---|---|---|
| #155 asynchronous notification error shows a success message | Frontend | `src/components/test-notification-late-error.test.tsx` (PR #173) | None. The backend already answers a failing mail server with 500 `INTERNAL_ERROR` without details (existing test in `reminders.test.ts`) | Backend unchanged; frontend test in the PR |
| #156 closed permission prompt reported as blocked | Frontend (browser permission) | `src/components/dismissed-permission-prompt.test.tsx` (PR #174) | None | Backend unchanged; frontend test in the PR |
| #160 two tabs duplicate the reminder notification | Frontend | `src/lib/notify-across-tabs.test.ts` (PR #175) | None. The backend never sends the same reminder twice in one run (existing test in `reminders.test.ts`) | Backend unchanged; frontend test in the PR |
| #161 success message contrast (WCAG AA) | Frontend (CSS) | `src/success-message-contrast.test.ts` (PR #176) | None | Backend unchanged; frontend test in the PR |

Backend check of the four fixes (QA run in a clean workspace on `develop` with PRs #173 to #176 merged together): the merge has no conflict, `git diff` shows no change under `src/backend`, 26 of 26 test file runs and 348 of 348 tests pass, and `npm run build` ends with exit code 0. The frontend numbers (269 of 269 tests, 57 of 57 E2E smoke tests) belong to the frontend QA report (`docs/final/e2e-test-report.md`). The final run on `main` after the release merge is still pending.

## 10. Performance (NFR-PRF-01)

Requirement: 95% of requests answer in under 500 ms with 1,000 subscriptions. The test creates 1,000 subscriptions, sends 5 warm-up and 100 measured requests to each of 5 endpoints, one after another, and fails if the overall p95 is 500 ms or more.

| Run | Storage | Overall p50 (ms) | Overall p95 (ms) | Max (ms) |
|---|---|---|---|---|
| `npm test` | memory | 9.0 | 44.5 | 68.7 |
| `npm test` | SQLite | 13.0 | 47.6 | 74.0 |
| `npm run test:coverage` | memory | 20.0 | 106.6 | 125.7 |
| `npm run test:coverage` | SQLite | 23.4 | 108.2 | 126.6 |

The slowest endpoints are the forecast and the insights (p95 of 40 to 56 ms in the normal run). The result is about 10 times below the limit. The coverage tool slows the code, so the coverage run is higher; it is shown for completeness. Earlier runs (2 and 13 December 2026, Windows and Linux) gave an overall p95 of 31 to 52 ms.

## 11. Docker container persistence across a restart

Status: pending. Mona prepares the Docker environment (`docker compose up --build`). The procedure to prove persistence is:

1. Start the application from a clean clone with `docker compose up --build` and wait for the health check.
2. Register an account, add two subscriptions and save the notification settings.
3. Stop and start the container (`docker compose restart`, then once with `docker compose down` and `docker compose up` without removing the volume).
4. Sign in again and check that the account, the subscriptions and the settings are still there.
5. Check the health check answer and the schema version.

The result, the commands and the screenshots are added here. Known limit: on Render's free tier the disk is ephemeral, so the data is lost on a redeploy; the Docker volume is the answer to this limit.

## 12. Known limits and open points

1. The three Sprint 4 browser bugs are tested end to end by the frontend QA, not by this report.
2. `NotificationService.runOnce()` is not safe for two calls at the same moment: in a test with a slow mailer, two simultaneous runs send the same reminder twice. The real server does not do this: `src/server.ts` starts a run only when the previous one has ended (`running` flag), and `server.ts` is not part of the unit tests. This is a hardening note for a future version (for example, if two server instances share one database), not a Sprint 4 defect. It is why the planned regression tests do not include two simultaneous runs.
3. `npm audit` reports 11 vulnerabilities (6 moderate, 1 high, 4 critical) in development dependencies; the production dependencies have none at the time of the Sprint 3 check. The count is rechecked at the final candidate.
4. Only GET endpoints are measured for performance; sign-up and sign-in (password hashing) are not.
5. The tests use a fake mailer. Real e-mail delivery on the live Render URL is checked by Mona.
6. On Windows the long evidence paths of the repository cannot be written by Git (MAX_PATH). This does not affect the tests.
7. Pull request #178 moves the backend test tools from Vitest 2.1.9 to Vitest 5.1.2 to clear the Dependabot alerts. A QA run of `develop` with #178 merged gives 26 of 26 file runs, 348 of 348 tests and `npm run build` exit code 0. The coverage numbers change because the new coverage provider counts differently: 98.14% statements, 95.20% branches, 96.93% functions, 99.75% lines (still far above the 50% requirement and the 95% target). If #178 is merged before the final candidate, sections 2, 5 and 10 are replaced with the numbers of the final run; the baseline above stays as the record of the run on `main` at 07731e7.

## 13. Evidence

| Evidence | Where |
|---|---|
| Baseline run output (`npm test`, `npm run test:coverage`, `npm run build`) | Screenshots and logs of 16 December 2026, added to `docs/final/evidence/` with the final run |
| Detailed test plan and Sprint 3 history | `docs/sprint-3/backend-test-report.md` |
| Contract | `api/openapi.yaml` v0.7.0 |
| Final run on the final candidate | pending |

## 14. Acceptance checklist

| Acceptance criterion | Status |
|---|---|
| Backend suite green | Passed on the baseline (348 of 348); final run pending |
| Coverage above 50% proven (target 95% or more) | Proven: 99.86% statements, 97.58% branches |
| Integration test report merged | This page; merge pending |
| Regression tests for #155, #156, #160 | Frontend tests are in PRs #173 to #175; backend unchanged and green (348 of 348); final run on `main` pending |
| Docker persistence across a restart verified | Pending (Mona) |
| Backend test report updated with the final counts | Pending (after the final run) |
