# Backend: REST API

Node.js 22 + Express 5 + TypeScript implementation of `api/openapi.yaml` v0.6.1.
Release 1: SQLite storage when `DB_PATH` is set (in memory otherwise), local accounts (sign-up / sign-in) plus the Sprint 1 test tokens in development, fixed mock exchange rates
(`sprint-1-fixed-v2`: TRY 1, USD 50, EUR 56). Needs Node.js 22.13+ (built-in SQLite). Database: `docs/sprint-3/database.md`.

```sh
npm ci
npm run dev            # http://localhost:8000, reloads on change
npm test               # vitest + supertest
npm run test:coverage  # coverage report in coverage/
npm run build          # type check, then compile to dist/
npm start              # production: node dist/server.js
```

Try it: `curl -H "Authorization: Bearer test-token-user-1" "localhost:8000/dashboard/summary?baseCurrency=USD"`

## Layout (follows `docs/architecture/architecture.md`, C4 level 3 and class diagram)

| Architecture component | File |
|---|---|
| Locale Resolver | `src/http/locale.ts` |
| Auth Filter, Auth Stub, TokenAuth (accounts + test tokens) | `src/http/auth.ts` |
| Auth Controller, Auth Service, Account Repository, passwords, session tokens | `src/http/auth-controller.ts`, `src/services/auth-service.ts`, `src/repository/account-repository.ts`, `src/auth/` |
| Request Validator | `src/http/validation.ts` |
| Subscriptions Controller | `src/http/subscriptions-controller.ts` |
| Dashboard Controller | `src/http/dashboard-controller.ts` |
| Problem Mapper | `src/http/problem.ts` (texts in `src/messages.ts`, codes in `src/errors.ts`) |
| Subscription Service | `src/services/subscription-service.ts` |
| Dashboard Service | `src/services/dashboard-service.ts` |
| Name Normalizer | `src/domain/name-normalizer.ts` |
| `Subscription.monthlyPrice()` | `src/domain/subscription.ts` |
| Exchange Rate Provider, FixedRateProvider | `src/rates/exchange-rate-provider.ts` |
| Subscription Repository (interface + in-memory) | `src/repository/subscription-repository.ts` |
| SQLite repositories, schema migrations | `src/db/sqlite-repositories.ts`, `src/db/migrations.ts`, `src/db/database.ts` |
| Budget Controller, Budget Service, Budget Repository | `src/http/budget-controller.ts`, `src/services/budget-service.ts`, `src/repository/budget-repository.ts` |
| Insight Service (savings suggestions) | `src/services/insight-service.ts` |
| Payment schedule, exact money arithmetic | `src/domain/schedule.ts`, `src/domain/money.ts` |
| Notification Controller, Notification Service, reminder run (#69) | `src/http/notification-controller.ts`, `src/services/notification-service.ts`, `src/repository/notification-repository.ts` |
| Mailer (SMTP via nodemailer, or log), e-mail texts | `src/mail/mailer.ts`, `src/mail/reminder-email.ts` |
| Wiring | `src/app.ts` · start-up and shutdown `src/server.ts` · settings `src/config.ts` |

Request order: Locale Resolver (400, English) → Auth Filter (401, localized) → JSON body → controller.
Operational routes (`src/http/ops.ts`) run before that and are not part of the contract: `GET /health`, the built UI when `STATIC_DIR` is set, and CORS when `CORS_ORIGINS` is set.

## Monthly total

Only ACTIVE subscriptions count. The forecast, simulator, budget and insights (v0.5.0) use the same exact arithmetic;
see `docs/sprint-3/scope-addition.md`. MONTHLY counts once, YEARLY is divided by 12, each amount is converted with the rate of the
Exchange Rate Provider. Nothing is rounded on the way: every term is kept as an exact fraction and there is one division at the
end, then the total is rounded to 2 decimals, half up. `tests/dashboard-service.test.ts` checks this against exact BigInt
arithmetic on 3000 random portfolios.

## Environment variables

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `8000` | Port to listen on |
| `HOST` | `0.0.0.0` | Interface to bind (all interfaces, needed inside a container) |
| `STATIC_DIR` | unset | Folder with the built UI (`src/frontend/dist`). When set, the API also serves the UI on the same origin |
| `DB_PATH` | unset | SQLite database file, e.g. `/data/subscriptions.db`. Unset = in-memory storage (data is lost on restart) |
| `CORS_ORIGINS` | unset | Comma-separated browser origins allowed to call the API when the UI is hosted elsewhere |
| `SMTP_URL` | unset | Mail server for reminder and password reset e-mails, e.g. `smtp://mailpit:1025` or `smtps://user:pass@smtp.example.com:465`. Unset = e-mails are written to the server log |
| `MAIL_FROM` | `Subscription Tracking System <no-reply@subscription-tracker.local>` | Sender of reminder e-mails |
| `APP_URL` | `http://localhost:<PORT>` | Public address of the app, used for the link in password reset e-mails, e.g. `https://subscription-tracking-system.onrender.com`. Never taken from the request |
| `JWT_SECRET` | random per start | Secret for session tokens, 32+ characters. Set it on a deployment, otherwise sign-ins end on restart |
| `AUTH_TEST_TOKENS` | `off` if `NODE_ENV=production`, else `on` | Accept the Sprint 1 test tokens. Must be off on a public deployment (NFR-SEC-04) |
| `REMINDER_INTERVAL_MINUTES` | `60` | How often the reminder run checks for due reminders (0 turns it off, max 1440) |

## Tests

Every test file runs twice (`vitest.workspace.ts`): with the in-memory repositories and with SQLite.

| File | What it checks |
|---|---|
| `tests/api.test.ts` | Every endpoint over HTTP: 200/201/204, 400, 401, 404, 409, localization, ownership |
| `tests/contract-responses.test.ts` | Every status and body the API returns is documented in `api/openapi.yaml` and matches its schema |
| `tests/contract.test.ts` | The contract file is valid OpenAPI 3.1 and has the operations the UI uses |
| `tests/dashboard-service.test.ts` | Conversion, yearly / 12, ACTIVE only, half-up rounding, rate provider |
| `tests/subscription-service.test.ts` | Service rules, repository scoping and the unique-name rule |
| `tests/ops.test.ts` | Health check, CORS, serving the UI, 500 without internals, configuration |
| `tests/database.test.ts` | SQLite: same repository contract as in memory, restart keeps data, migrations, constraints, rollback |
| `tests/features.test.ts` | v0.5.0: categories, trials, payment schedule, forecast, budget, simulation, insights |
| `tests/auth.test.ts` | Sign-up, sign-in, passwords, session tokens, attempt limit, test tokens on/off, data per account |
| `tests/reminders.test.ts` | #69: due reminders (1/3/7 days, trial end), e-mail texts TR/EN, settings API, test e-mail, one e-mail per user, no repeats, retry after SMTP failure |
