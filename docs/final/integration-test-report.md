# Automated Integration Test Report: Backend, Database and API (Sprint 4)

Owner: Baran Nayman (QA & Test Automation Engineer). Sprint 4 task: Backend / DB QA.
Status: the final release-candidate numbers are recorded; ready for review. The report keeps three states of the code apart: (a) the historical baseline on `main` at 07731e7 (16 December 2026, Vitest 2.1.9); (b) the `develop` state at 07e5d12f8029242cc1de39c4efc219cd8ac14fad (19 December 2026, Vitest 5.1.2); (c) the final integrated release-candidate run on `develop` at 98093f347c820b0c231f297715200a120cc7fc19 (19 December 2026, Vitest 5.1.2), the release-candidate SHA given by the Scrum Master, whose result is in section 5.0. The numbers of (a) and (b) stay as history.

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
| Docker container persistence across a restart | Proven by two green CI workflows (App CI Docker job, Compose smoke) on the release candidate 98093f3 (and earlier on 07e5d12) | Section 11 |
| Frontend, browser and end-to-end tests | No | Pelin's report: `docs/final/e2e-test-report.md` |

## 2. Test environment

| Item | (a) Historical baseline, 16 December 2026 | (b) Current develop state, 19 December 2026 |
|---|---|---|
| Commit under test | `main` at 07731e7 ("docs: add jury product demo script draft"); since the tag Sprint-3 only documents changed | `develop` at 07e5d12f8029242cc1de39c4efc219cd8ac14fad (merge of PR #178) |
| Machine | Windows 11 (version 26H2, build 26300.10251) laptop of the QA engineer (PowerShell 5.1) | The same machine |
| Node.js | v26.14.0 (the project requires 22.13 or newer) | v26.14.0 |
| Test tools | Vitest 2.1.9, Supertest, v8 coverage | Vitest 5.1.2, Supertest, v8 coverage |
| Install | `npm ci` | `npm ci`: 172 packages, 0 vulnerabilities |
| Storage | Every test file runs twice: on in-memory storage and on SQLite (Node.js built-in SQLite, in-memory database) | The same; the two runs are now Vitest projects named memory and sqlite in `vitest.config.ts` |
| Mail | A fake mailer in the tests; no real SMTP server is used | The same |
| (c) Final release candidate (section 5.0) | `develop` at 98093f347c820b0c231f297715200a120cc7fc19 (merge of PR #194, 19 December 2026); the same machine as (b), Vitest 5.1.2, `npm ci`: 172 packages, 0 vulnerabilities | |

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

## 5. Results

### 5.0 Final release-candidate run (c)

Measured on 19 December 2026 between 23:22 and 23:35 (UTC+3) on `develop` at 98093f347c820b0c231f297715200a120cc7fc19 (merge of PR #194; it contains PR #195 and PR #194), the release-candidate SHA given by the Scrum Master. `git rev-parse HEAD` printed this SHA before the run. Machine: the Windows 11 laptop of the QA engineer (same as (b)); Vitest 5.1.2. Nothing under `src/backend` changed since 07e5d12; the changes since then are frontend files, documents and the SonarCloud workflow.

| Command (in `src/backend`) | Result |
|---|---|
| `npm ci` | 172 packages, 0 vulnerabilities |
| `npm test` (started 23:22:48) | Exit code 0. 26 of 26 test files and **348 of 348 tests** passed, 16.66 s |
| `npm run test:coverage` (started 23:33:34, about ten minutes after the previous run) | Exit code 0. 26 of 26 test files and **348 of 348 tests** passed, 30.38 s. Coverage: 98.14% statements, 95.20% branches, 96.93% functions, 99.75% lines (requirement 50%, target 95%) |
| `npm run build` (type check and build) | Exit code 0 |

Performance NFR-PRF-01 in the `npm test` run (limit: p95 below 500 ms, 1,000 subscriptions, 500 requests per storage):

| Storage | Overall p50 (ms) | Overall p95 (ms) | Max (ms) |
|---|---|---|---|
| memory | 6.5 | 30.3 | 41.4 |
| SQLite | 8.2 | 31.6 | 44.6 |

Coverage per folder (identical to the table of section 5.1):

| Folder | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| src | 100 | 100 | 100 | 100 |
| src/auth | 98 | 91.17 | 91.66 | 100 |
| src/db | 99.15 | 100 | 100 | 98.98 |
| src/domain | 100 | 100 | 100 | 100 |
| src/http | 97.05 | 95.37 | 97.18 | 100 |
| src/mail | 96.55 | 73.68 | 94.11 | 96.42 |
| src/rates | 100 | 100 | 100 | 100 |
| src/repository | 98.92 | 94.59 | 100 | 100 |
| src/services | 97.92 | 94.23 | 92.85 | 100 |

The CI runs on the same SHA agree with this run (all green, 19 December 2026, started by the merge of PR #194):

| Workflow run | Result |
|---|---|
| App CI, run 224 | Backend job: 26 of 26 files, 348 of 348 tests, coverage 98.14 / 95.20 / 96.93 / 99.75, gate of 50% passed. Frontend job: 23 test files, 286 tests, coverage 85.85% branches to 92.75% lines. Docker job: passed. Artifacts: `backend-coverage-report` (197 KB) and `frontend-coverage-report` (290 KB) |
| Compose smoke, run 38 | Passed (data survives a restart of the app container and `docker compose down` / `up`; section 11) |
| Contract CI, run 432 and E2E smoke, run 144 | Passed |

Remark: a first attempt of the coverage command at about 23:29 was cut off after a few seconds (exit code -1) while it was running, most likely because extra commands pasted into the console were read by the running program. No test had failed. The command was repeated alone and passed; the numbers above are from the repeated run.

### 5.1 Current develop state (b)

Measured on 19 December 2026 between 01:13 and 01:18 (UTC+3), on `develop` at 07e5d12f8029242cc1de39c4efc219cd8ac14fad, Windows 11, Node.js v26.14.0, Vitest 5.1.2. Backend files changed since the Sprint 3 state of `develop` (ee80a47): only `package.json`, `package-lock.json`, `vitest.config.ts` and the removed `vitest.workspace.ts` (PR #178); no file under `src/backend/src` or `src/backend/tests`.

| Item | Result |
|---|---|
| Test files | 13 (26 file runs on the two storages): 26 passed |
| Total test runs | **348 passed, 0 failed** (174 × 2 storages); the cases per file are the same as in section 5.2 |
| Duration | 18.6 s for `npm test`, 26.4 s with coverage |
| Type check (`npm run build`) | Passed (exit code 0) |
| Coverage (v8) | 98.14% statements, 95.20% branches, 96.93% functions, 99.75% lines |
| GitHub CI on Linux (App CI #185, `develop` at 07e5d12, 18 December 2026, 14:36 UTC+3) | Backend job green: 26 of 26 test files, 348 of 348 tests, 23.77 s, Vitest 5.1.2, coverage 98.14 / 95.2 / 96.93 / 99.75 (statements / branches / functions / lines); the coverage gate of 50% passed; the uncovered lines are the same two (`src/db/database.ts` 14, `src/mail/reminder-email.ts` 12) |

Coverage per folder (current develop state; the CI log of App CI #185 shows the same per-folder values):

| Folder | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| src (app, config, errors, messages, types) | 100 | 100 | 100 | 100 |
| src/auth | 98 | 91.17 | 91.66 | 100 |
| src/db | 99.15 | 100 | 100 | 98.98 |
| src/domain | 100 | 100 | 100 | 100 |
| src/http | 97.05 | 95.37 | 97.18 | 100 |
| src/mail | 96.55 | 73.68 | 94.11 | 96.42 |
| src/rates | 100 | 100 | 100 | 100 |
| src/repository | 98.92 | 94.59 | 100 | 100 |
| src/services | 97.92 | 94.23 | 92.85 | 100 |

The requirement is at least 50% and the target is 95% or more. Both are met. The only uncovered lines are `src/db/database.ts` line 14 and `src/mail/reminder-email.ts` line 12.

Two remarks on these numbers:

1. Vitest 5 counts coverage differently from Vitest 2, so the percentages of (b) cannot be compared with the historical ones of (a). The same figures (98.14 / 95.20 / 96.93 / 99.75) were obtained on Linux with Vitest 5 in a clean workspace and in the GitHub CI run App CI #185, so with one Vitest version the result does not depend on the machine. With Vitest 2 the GitHub CI on Linux showed 99.86 / 97.59 / 96.58 / 99.86 and the Windows laptop 99.86 / 97.58 / 96.52 / 99.86, a small environment difference.
2. One transient error was seen and is kept here on purpose. In the first `npm run test:coverage` right after `npm test`, one test (`contract-responses`, memory storage) failed with `connect ENOBUFS 127.0.0.1:65532` (347 passed, 1 failed). Windows had no free local connection slots for a moment, because the performance test opens thousands of local connections. After about three minutes the same command passed (26 of 26 file runs, 348 of 348). The same test had passed in the `npm test` run just before, and it passed in the GitHub CI on Linux (App CI #185, first attempt, no `ENOBUFS`); the error comes from the machine, not from the code.

### 5.2 Historical baseline (a)

Measured on 16 December 2026 between 22:46 and 22:51 (UTC+3), on `main` at 07731e7 with Vitest 2.1.9.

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

#### Coverage of the historical baseline (v8)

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
| Password reset | password-reset, password-reset-qa | 202 without a body for every address; at most 3 reset e-mails per address in 15 minutes (`MAX_RESET_REQUESTS` = 3); link works once and expires after 30 minutes; older links stop working; only the SHA-256 of the token is stored; same-second sessions (A); two links at the same moment (B); link created while hashing (C); failed update leaves no half-applied state (D); overlapping old-password sign-in (E) | Passed |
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

### 9.2 Sprint 4 bugs #155, #156, #160, #161 and the later findings #193, #187

All four bugs are fixed in the browser code only (`browserNotify.ts`, `NotificationsDialog.tsx`, `styles.css`, i18n texts). #155 and #160 happen only in the browser (Notification API, service worker, locks between tabs), so a backend test cannot reproduce them. Each fix has its own frontend regression test that fails on the old code. The backend is unchanged by the four fixes. The statuses are kept apart in three parts. Two later frontend findings are listed after the table of part (b): #160 needed a second fix, and #193 and #187 were found in the final QA.

**(a) Historical QA run, 16 December 2026.** The four fixes were then open pull requests #173 to #176. In a clean workspace they were merged together on top of `develop` (ee80a47): no conflict, no change under `src/backend`, 26 of 26 file runs and 348 of 348 backend tests, `npm run build` exit code 0, and, as stated by the author of the fixes, 269 frontend tests in that workspace (not measured by this report). This run is historical: the pull requests have been merged since then, and the frontend count has changed.

**(b) Current develop state, 19 December 2026 (07e5d12f8029242cc1de39c4efc219cd8ac14fad).** The fixes are merged into `develop`: #173 (#155), #174 (#156), #175 (#160) and #176 (#161), together with #177 (Compose smoke workflow), #185, #186, #189 and #178 (Vitest 5). The backend suite on this state is the one of section 5.1: 348 of 348 tests, `npm run build` exit code 0. The frontend suite has 277 tests on this state (272 after #186 and 277 after #185, as counted by the reviewer in the review of PR #180); the frontend numbers belong to the frontend QA report (`docs/final/e2e-test-report.md`).

| Bug | Layer | Regression test (frontend, merged with the fix) | Backend impact | Status on develop |
|---|---|---|---|---|
| #155 asynchronous notification error shows a success message | Frontend | `src/components/test-notification-late-error.test.tsx` (PR #173) | None. The backend already answers a failing mail server with 500 `INTERNAL_ERROR` without details (existing test in `reminders.test.ts`) | Merged; backend unchanged, 348 of 348 |
| #156 closed permission prompt reported as blocked | Frontend (browser permission) | `src/components/dismissed-permission-prompt.test.tsx` (PR #174) | None | Merged; backend unchanged, 348 of 348 |
| #160 two tabs duplicate the reminder notification | Frontend | `src/lib/notify-across-tabs.test.ts` (PR #175, first fix); `src/lib/notify-account-switch.test.ts` (4 tests, PR #195, second fix) | None. The backend never sends the same reminder twice in one run (existing test in `reminders.test.ts`) | Both fixes are merged (#175 earlier, #195 on 19 December). The frontend QA retest on 07e5d12 still found the duplicate in 8 of 10 account-switch trials; #195 covers this second scenario of the same bug, not a regression (author of the fixes). Backend unchanged, 348 of 348 |
| #161 success message contrast (WCAG AA) | Frontend (CSS) | `src/success-message-contrast.test.ts` (PR #176) | None | Merged; backend unchanged, 348 of 348 |

Pull requests after 07e5d12 (19 December 2026): #195 and #194 are merged into `develop` and are part of the release candidate 98093f347c820b0c231f297715200a120cc7fc19; #188 is not part of it.

| Pull request | What | Regression test | Status |
|---|---|---|---|
| #195 | Second fix for #160 (P2): after an account switch both tabs showed the reminder, because the second tab read an older copy of `localStorage`. Delivered reminders are now also recorded in IndexedDB (`sharedMarks.ts`) | `src/lib/notify-account-switch.test.ts` (4 tests, the first two fail on `develop`) | Merged on 19 December 2026, 23:06 (merge commit 2f6a18e); all 6 checks passed |
| #194 | #193 (P2, WCAG 1.4.10 Reflow): Sign out was outside the screen at 320 px width and 400% zoom; the header controls now wrap, and a hidden table of the forecast chart no longer widens the page | `src/header-reflow.test.ts` (5 tests) and two new checks in `e2e/smoke_test.py` | Merged on 19 December 2026, 23:08 (merge commit 98093f3, the release candidate); all 6 checks passed |
| #188 | #187 (P3): "Save 1 subscriptions" now uses the singular for one row | `src/components/quick-start-plural.test.tsx` (3 tests, fail on `develop`) | Not in the release candidate. At the time of the final run it was open, approved by frontend QA, with all 5 checks passed; scope decision of the product owner: not a release blocker, merged only if it is ready before the freeze |

Backend check: before the merge, a clean-workspace run of `develop` at 07e5d12 with #188, #194 and #195 together gave no conflict, no change under `src/backend`, 348 of 348 backend tests and `npm run build` exit code 0. The official run is the one of section 5.0 on the release candidate.

**(c) Final integrated release-candidate run, 19 December 2026 (98093f347c820b0c231f297715200a120cc7fc19).** The backend commands of section 4 were run on the release candidate: `npm ci` 0 vulnerabilities, `npm test` 348 of 348, `npm run test:coverage` 348 of 348 with 98.14 / 95.20 / 96.93 / 99.75, `npm run build` exit code 0 (section 5.0). Nothing under `src/backend` changed since 07e5d12. The release candidate contains the regression tests of all five bugs: #155 (`test-notification-late-error.test.tsx`), #156 (`dismissed-permission-prompt.test.tsx`), #160 (`notify-across-tabs.test.ts` and `notify-account-switch.test.ts`), #161 (`success-message-contrast.test.ts`) and #193 (`header-reflow.test.ts` and two checks in `smoke_test.py`); the frontend job of App CI run 224 on this SHA passed with 23 test files and 286 tests. #193 is listed with the four earlier bugs, as agreed with the author of the fixes.

## 10. Performance (NFR-PRF-01)

Requirement: 95% of requests answer in under 500 ms with 1,000 subscriptions. The test creates 1,000 subscriptions, sends 5 warm-up and 100 measured requests to each of 5 endpoints, one after another, and fails if the overall p95 is 500 ms or more.

| Run | Storage | Overall p50 (ms) | Overall p95 (ms) | Max (ms) |
|---|---|---|---|---|
| `npm test` | memory | 9.0 | 44.5 | 68.7 |
| `npm test` | SQLite | 13.0 | 47.6 | 74.0 |
| `npm run test:coverage` | memory | 20.0 | 106.6 | 125.7 |
| `npm run test:coverage` | SQLite | 23.4 | 108.2 | 126.6 |

Current develop state (b), 19 December 2026, Vitest 5.1.2, `npm test`:

| Run | Storage | Overall p50 (ms) | Overall p95 (ms) | Max (ms) |
|---|---|---|---|---|
| `npm test` | memory | 6.8 | 42.0 | 65.8 |
| `npm test` | SQLite | 11.4 | 45.6 | 54.2 |

GitHub CI on Linux, App CI #185 (`develop` at 07e5d12, `npm run test:coverage` in the Backend job, so with the coverage tool switched on):

| Run | Storage | Overall p50 (ms) | Overall p95 (ms) | Max (ms) |
|---|---|---|---|---|
| CI backend job | memory | 11.6 | 64.4 | 94.1 |
| CI backend job | SQLite | 9.8 | 57.7 | 74.2 |

Release candidate (c), 19 December 2026, `develop` at 98093f3, Windows, Vitest 5.1.2, `npm test`:

| Run | Storage | Overall p50 (ms) | Overall p95 (ms) | Max (ms) |
|---|---|---|---|---|
| `npm test` | memory | 6.5 | 30.3 | 41.4 |
| `npm test` | SQLite | 8.2 | 31.6 | 44.6 |

The first table is the historical run (a). In the first run with coverage of (b) the SQLite run gave an overall p95 of 101.4 ms (p50 17.9 ms, max 125.9 ms); the memory table of that run was not recorded.

The slowest endpoints are the forecast and the insights (p95 of 40 to 56 ms in the normal run). The result is about 10 times below the limit. The coverage tool slows the code, so the coverage run is higher; it is shown for completeness. Earlier runs (2 and 13 December 2026, Windows and Linux) gave an overall p95 of 31 to 52 ms.

## 11. Docker container persistence across a restart

Persistence of the SQLite data across a container restart is proven by two GitHub Actions workflows of the repository. They run on a Linux runner, not on the QA laptop (Docker is not installed on it).

| Workflow (job) | What it does | What it proves |
|---|---|---|
| App CI, job "Docker - build, persistence, and production auth check" (`.github/workflows/app-ci.yml`) | Builds the production image, starts a container with the named volume `sts-ci-data` mounted on `/data`, registers an account and creates a subscription, removes the container, starts a new container on the same volume, and reads the subscription with the same token | The data of the account and the subscription are still there after the container is replaced (log line: "SQLite persistence across container restart verified.") |
| Compose smoke, job "docker compose up --build from a clean clone" (`.github/workflows/compose-smoke.yml`, PR #177) | Starts the stack from a clean checkout with `docker compose up --build`, writes data through the UI and API (including the password reset e-mail through Mailpit), runs `docker compose restart app`, then `docker compose down` and `docker compose up` with the volume `sts-data` kept, and verifies the data after each step with `scripts/compose_smoke.py` | The data survives a restart of the app container and a `down` / `up` of the whole Compose stack, because it lives in the `sts-data` volume |

Evidence for the release candidate `develop` at 98093f347c820b0c231f297715200a120cc7fc19 (both runs green, 19 December 2026, started by the merge of pull request #194):

| Workflow run | Result | Link |
|---|---|---|
| Compose smoke, run 38 (47 s) | All steps passed: `docker compose up --build`; UI, API, SQLite and the reset e-mail through Mailpit; the SQLite file is on the data volume; data survives a restart of the app container; data survives `docker compose down` / `up` (volume kept); "Logs on failure" skipped because nothing failed | https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/50533865651 |
| App CI, run 224, job "Docker - build, persistence, and production auth check" (34 s) | Passed (the whole run is green in 1 min 44 s) | https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/50533865648 |

Earlier evidence for `develop` at 07e5d12f8029242cc1de39c4efc219cd8ac14fad (both runs green, 18 December 2026, 14:36 UTC+3, after the merge of pull request #178):

| Workflow run | Result | Link |
|---|---|---|
| Compose smoke #12 (57 s) | All steps passed: `docker compose up --build`; UI, API, SQLite and the reset e-mail through Mailpit; the SQLite file is on the data volume; data survives a restart of the app container; data survives `docker compose down` / `up` (volume kept); the step "Logs on failure" was skipped because nothing failed | https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/50287072651 |
| App CI #185, job "Docker - build, persistence, and production auth check" (34 s) | All steps passed: production image build; Node.js 22.13 or newer and the `sqlite3` CLI in the image; smoke test of container health, static UI, production auth (401) and SQLite persistence; clean-up | https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/50287072666 |

The App CI Docker job also ended green on pull request #180 after one re-run: the first attempt failed after 13 seconds with `429 Too Many Requests` from Docker Hub while pulling `node:22-alpine` (a rate limit of the registry, not a code problem).

Known limit: on Render's free tier the disk is ephemeral, so the data is lost on a redeploy; the Docker volume is the answer to this limit.

## 12. Known limits and open points

1. The four Sprint 4 bugs (#155, #156, #160, #161) are browser bugs. They are tested by the frontend QA (unit tests of each fix and the E2E smoke run), not by this report; this report shows that the backend is unchanged and green.
2. `NotificationService.runOnce()` is not safe for two calls at the same moment: in a test with a slow mailer, two simultaneous runs send the same reminder twice. The real server does not do this: `src/server.ts` starts a run only when the previous one has ended (`running` flag), and `server.ts` is not part of the unit tests. This is a hardening note for a future version (for example, if two server instances share one database), not a Sprint 4 defect. It is why the planned regression tests do not include two simultaneous runs.
3. `npm audit`: 11 development-dependency vulnerabilities (6 moderate, 1 high, 4 critical) were reported before PR #178. On `develop` at 07e5d12 and on the release candidate 98093f3 `npm ci` in `src/backend` reports 0 vulnerabilities.
4. Only GET endpoints are measured for performance; sign-up and sign-in (password hashing) are not.
5. The tests use a fake mailer. Real e-mail delivery on the live Render URL is checked by Mona.
6. On Windows the long evidence paths of the repository cannot be written by Git (MAX_PATH). This does not affect the tests.
7. PR #178 moved the backend test tools from Vitest 2.1.9 to Vitest 5.1.2 (merged). The coverage percentages of Vitest 5 are not comparable with those of Vitest 2 (see section 5.1); the historical numbers stay in the report as the record of the run on `main` at 07731e7.
8. On Windows, running `npm test` and `npm run test:coverage` one right after the other can fail once with `ENOBUFS` because the local connection slots are used up for a few minutes (section 5.1). Waiting about three minutes before the second run avoids it; GitHub CI on Linux is not affected. The final run of section 5.0 did not show it.
9. The CI runs carry one non-blocking warning: "Node.js 20 is deprecated" for `actions/checkout@v4`, which GitHub runs on Node 24 anyway. It does not affect the product code or the test result. GitHub keeps run pages and artifacts for a limited time (90 days by default), so the totals of the runs are copied into this report.
10. #188 (P3, wording of one Quick Start row) is not part of the release candidate; the product owner decided that it is not a release blocker (section 9.2).

## 13. Evidence

| Evidence | Where |
|---|---|
| Output of `npm ci`, `npm test`, `npm run test:coverage` and `npm run build` on the release candidate 98093f347c820b0c231f297715200a120cc7fc19 (19 December 2026, 23:22 to 23:35) | Quoted in section 5.0; the full console logs are kept on the QA laptop and can be attached on request |
| Output of the same commands on `develop` at 07e5d12 (19 December 2026) and on `main` at 07731e7 (16 December 2026, historical) | Quoted in sections 5.1 and 5.2 |
| App CI run 224 for the release candidate (Backend, Frontend and Docker jobs, all green) | https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/50533865648 ; the summary shows 26 of 26 files, 348 of 348 tests and coverage 98.14 / 95.20 / 96.93 / 99.75, equal to section 5.0 |
| Artifacts of App CI run 224 | `backend-coverage-report` (197 KB) and `frontend-coverage-report` (290 KB), produced in the same run |
| Compose smoke, run 38 for the release candidate (green) | https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/50533865651 |
| Contract CI, run 432 and E2E smoke, run 144 for the release candidate | Both green (same commit), listed under Actions for the branch `develop` |
| Earlier: App CI run 185 for `develop` at 07e5d12 (Backend, Frontend and Docker jobs, all green) | https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/50287072666 ; the Backend job log shows 26 of 26 files, 348 of 348 tests and the coverage table 98.14 / 95.2 / 96.93 / 99.75, equal to section 5.1 |
| Earlier: artifacts of App CI run 185 | `backend-coverage-report` (197 KB) and `frontend-coverage-report` (286 KB), produced in the same run |
| Earlier: Compose smoke, run 12 for `develop` at 07e5d12 (green) | https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/50287072651 |
| Earlier: Contract CI, run 381 and E2E smoke, run 105 for `develop` at 07e5d12 | Both green (same commit, 18 December 2026, 14:36 UTC+3), listed under Actions for the branch `develop` |
| Detailed test plan and Sprint 3 history | `docs/sprint-3/backend-test-report.md` |
| Contract | `api/openapi.yaml` v0.7.0 |
| Final integrated release-candidate run | Done: section 5.0 and section 9.2, part (c) |

## 14. Acceptance checklist

| Acceptance criterion | Status |
|---|---|
| Backend suite green | Passed on the release candidate `develop` at 98093f347c820b0c231f297715200a120cc7fc19 (348 of 348 on memory and SQLite, exit code 0, `npm run build` exit code 0; section 5.0). Earlier: the historical baseline (`main` at 07731e7) and `develop` at 07e5d12, also 348 of 348 |
| Coverage above 50% proven (target 95% or more) | Proven on the release candidate: 98.14% statements, 95.20% branches, 96.93% functions, 99.75% lines; the GitHub CI run App CI 224 shows the same values and passed the 50% gate |
| Integration test report merged | This page; the pull request is #180, ready for review, to be merged into `develop` by the Scrum Master before the release pull request |
| Regression tests for #155, #156, #160, #161 | Merged with the fixes (PRs #173 to #176), plus the second fix for #160 (#195) and #193 (#194); all are in the release candidate, the backend is unchanged and green (section 9.2) |
| Docker persistence across a restart verified | Proven on the release candidate by Compose smoke run 38 and the Docker job of App CI run 224 (section 11) |
| CI artifacts match the report | App CI run 224: `backend-coverage-report` (197 KB) and `frontend-coverage-report` (290 KB); the totals equal section 5.0 (section 13) |
| Backend test report updated with the final counts | `docs/sprint-3/backend-test-report.md`, section 11, in pull request #196 |
| Final integrated release-candidate run | Done on 98093f347c820b0c231f297715200a120cc7fc19 (section 5.0) |
