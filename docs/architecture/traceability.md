# Traceability: SRS → OpenAPI → Architecture → Tests

Owner: Ece Koçak (Lead Architect). Checked against `develop` at `98093f3` (20 December 2026).

This page links every requirement to the operations of `api/openapi.yaml` (v0.7.0), to the place in
[`architecture.md`](architecture.md) where it is designed, and to the automated tests that check it.
Sources of the requirements: the Sprint 2 SRS (`docs/sprint-2/docs/sprint-2/SRS.md`, FR-01 to FR-12 and the
stories US-01 to US-06 as mapped in `docs/sprint-2/ui-api-integration-map.md`) and the Sprint 3 addendum
(`docs/sprint-3/SRS.md`, US-07 to US-14, S3-DB, S3-AUTH).

Paths of tests are relative to `src/backend/tests/` (backend, Vitest on both storages) and
`src/frontend/src/` (frontend, Vitest). "§" is a section of `architecture.md`.
The page records where a requirement is covered; it does not repeat test results. The results are in
`docs/final/integration-test-report.md` and `docs/sprint-3/backend-test-report.md`.

## 1. Sprint 2 stories and requirements

| Requirement | OpenAPI operations | Architecture | Backend tests | Frontend tests |
|---|---|---|---|---|
| US-01 / FR-01, FR-11 language (TR, EN) | every operation (`Accept-Language`) | §3 Locale Resolver | `api.test.ts` ("US-01 localized errors") | `App.test.tsx`, `i18n/coverage.test.tsx`, `i18n/i18n.test.ts` |
| US-02 / FR-02 create a subscription | `createSubscription` | §3 Subscriptions Controller, Request Validator, Subscription Service, Name Normalizer; §4.1; §5.1 | `api.test.ts` ("US-02 create subscription"), `subscription-service.test.ts` (Name Normalizer BR-05, repository, service) | `App.test.tsx`, `components/dialogs.test.tsx` |
| US-05 / FR-03 to FR-06 list, edit, status, delete | `listSubscriptions`, `getSubscription`, `updateSubscription`, `deleteSubscription` | §3 Subscriptions Controller, Subscription Service; §5.3; §6 state machine | `api.test.ts` ("US-05 read", update, delete, 404 for another user's id), `subscription-service.test.ts` | `App.test.tsx`, `components/extras.test.tsx` (search, sort, export), `components/final-payment.test.tsx` |
| US-03 / FR-07, FR-08 monthly total and dashboard summary | `getDashboardSummary` | §3 Dashboard Controller, Dashboard Service; §5.2 | `api.test.ts` ("US-03 / US-06 dashboard summary"), `dashboard-service.test.ts` (monthly equivalent, rounding) | `App.test.tsx`, `components/refresh.test.tsx` |
| US-06 / FR-09, FR-10 base currency and conversion | `getDashboardSummary` (`baseCurrency`) | §3 Dashboard Service; §4.1 `ExchangeRateProvider`, `FixedRateProvider` | `dashboard-service.test.ts` (Exchange Rate Provider, NFR-MNT-05), `api.test.ts` | `lib/money.test.ts`, `App.test.tsx` (FE-CUR-01) |
| US-04 responsive layout (viewports) | none (frontend only) | §2 Web Frontend container | none tagged US-04 (see section 4) | `header-reflow.test.ts` (narrow screens, #193) |
| FR-12 authentication and resource ownership | `registerAccount`, `login`, `getCurrentUser` | §3 Auth Filter, Auth Service, Token Service; §5.4 | `auth.test.ts`, `api.test.ts` (another user's id gives 404), `features.test.ts` (rejects another user's id) | `components/auth.test.tsx` |

## 2. Sprint 3 requirements

| Requirement | OpenAPI operations | Architecture | Backend tests | Frontend tests |
|---|---|---|---|---|
| US-07 categories and category chart | `createSubscription`, `updateSubscription` (`category`), `getDashboardSummary` (`byCategory`) | §3 Dashboard Service; §4.1 `Category`, `CategoryTotal` | `features.test.ts` ("categories") | `components/features.test.tsx` (FE-CAT-01) |
| US-08 free-trial tracking | `createSubscription`, `updateSubscription` (`trialEndsAt`), `getForecast` (payments before the trial end are free) | §3 Dashboard Service; §4.1 `Subscription` | `features.test.ts` ("free trial tracking") | `components/trial-first-charge.test.tsx`, `components/features.test.tsx` |
| US-09 payment calendar and reminders | `getForecast` (calendar), `getNotificationSettings`, `updateNotificationSettings`, `sendTestNotification` | §3 Notification Controller, Notification Service; §4.2 `ReminderScheduler`, `Mailer`; §5.5 | `reminders.test.ts` (due reminders, e-mails, settings API, run, mail transports), `features.test.ts` ("payment schedule") | `components/notifications.test.tsx`, `lib/notify-across-tabs.test.ts`, `lib/notify-account-switch.test.ts`, `components/dismissed-permission-prompt.test.tsx`, `components/test-notification-late-error.test.tsx` |
| US-10 twelve-month forecast | `getForecast` | §3 Dashboard Service (forecast) | `features.test.ts` ("12-month forecast and calendar", "12-month forecast window (US-10)") | `components/features.test.tsx` (FE-FOR-01, FE-FOR-03) |
| US-11 monthly budget and warning | `getBudget`, `setBudget`, `deleteBudget` | §3 Budget Controller, Budget Service; §4.1 `Budget`, `BudgetStatus`, `BudgetLevel` | `features.test.ts` ("budget limit and alarm") | `components/BudgetDialog.test.tsx`, `components/features.test.tsx` |
| US-12 scenario simulator | `simulateDashboard` | §3 Dashboard Service (simulation, stores nothing) | `features.test.ts` ("scenario simulator") | `components/features.test.tsx` |
| US-13 savings assistant | `listInsights` | §3 Insight Service; §4.1 `Insight`, `InsightType` | `features.test.ts` ("savings assistant") | `components/features.test.tsx` |
| US-14 one-click add (service catalog) | none (frontend only; the subscription uses `createSubscription`) | "What changed since Sprint 2" (frontend-only note); §7 (templates are not stored) | none (no API) | `lib/catalog.test.ts`, `components/features.test.tsx`, `components/refresh.test.tsx` |
| S3-AUTH-01 registration and sign-in | `registerAccount`, `login`, `getCurrentUser` | §3 Public Auth Controller, Auth Service, Token Service; §5.4 | `auth.test.ts` | `components/auth.test.tsx` |
| Password reset (#138, #139; `docs/sprint-3/authentication.md`) | `requestPasswordReset`, `resetPassword` | §3 Auth Service; §4.2 `PasswordResetRepository`; §5.6 | `password-reset.test.ts`, `password-reset-qa.test.ts` | `components/auth.test.tsx` |
| S3-DB-01, S3-DB-02 persistent storage and ownership | none | §2.1 deployment (SQLite on a volume); §7 data model | `database.test.ts` ("keeps all data after the app restarts"), `ops.test.ts` (health, serving the UI) | none |

## 3. Non-functional requirements and contract

| Requirement | Architecture | Automated check |
|---|---|---|
| Responses and routes follow `api/openapi.yaml` | §8.1 differences between contract and implementation | `contract.test.ts` (valid OpenAPI 3.1 document, routes), `contract-responses.test.ts` (every response of a CRUD and dashboard scenario against its schema); CI workflow "Contract CI" |
| NFR-PRF-01 p95 below 500 ms with 1,000 subscriptions | Not described in `architecture.md`; results are in `docs/final/integration-test-report.md` section 10 | `performance.test.ts` |
| NFR-MNT-05 replaceable exchange-rate provider | §4.1 `ExchangeRateProvider` | `dashboard-service.test.ts` |
| NFR-SEC headers, token-only access, CORS, health | §3 Operational routes, Auth Filter | `ops.test.ts`, `auth.test.ts` |
| US-01 to US-06 in a real browser (real React UI, real API) | §2.1 CI workflows | `src/frontend/e2e/smoke_test.py`, CI workflow "E2E smoke" |
| Single-command start and data kept after a restart | §2.1 | CI workflows "Compose smoke" and the Docker job of "App CI" |

## 4. Gaps and notes

- **Every operation is covered.** All 20 operations of `api/openapi.yaml` appear in sections 1 and 2.
- **US-04 has no automated test tagged with its id.** Its evidence is in `docs/sprint-1/us-04-*.md` and in the Sprint 2 design documents; the narrow-screen behaviour (#193) is checked by `header-reflow.test.ts`.
- **US-14 and the language switch are frontend only.** They have no API operation, so the contract test does not apply.
- **Sprint 3 backend tests are named after the features, not after the story ids** (`features.test.ts` uses "feature 1" to "feature 7" next to US-10). The mapping above follows the test descriptions.
- **NFR-PRF-01 is not described in `architecture.md`.** The architecture document has no section on performance. The requirement is checked by `performance.test.ts` and reported in `docs/final/integration-test-report.md` section 10.
- **Cross-tab reminder delivery** (#160, #195) is a browser behaviour, checked only by the frontend tests listed under US-09.
