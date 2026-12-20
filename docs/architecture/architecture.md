# Architecture: Subscription Tracking System (Sprint 3, updated in Sprint 4)

Owner: Ece Koçak (Lead Architect). Source of truth for the API: `api/openapi.yaml` (v0.7.0).
Items marked **[TBD]** need a team decision.

## What changed in Sprint 4 (final submission)

- No contract change: `api/openapi.yaml` stays at v0.7.0. The backend source (`src/backend/src`) is unchanged since the Sprint 3 delivery commit `ee80a47`; only the test tooling changed (#178: Vitest 5, Vite 8, `vitest.config.ts` projects instead of `vitest.workspace.ts`, development dependencies updated so that `npm audit` reports no vulnerabilities).
- Frontend fixes without a new component or interface: a closed permission prompt is no longer reported as blocked (#156), a late browser error replaces the test notification's success message (#155), one tab of a browser delivers a reminder notification (#160 and its account-switch retest #195: Web Locks API plus a shared record of delivered reminders in IndexedDB, Section 5.5), the success message contrast (#161, #182), the dialog role (#183) and the header controls wrapping on narrow screens (#193, #194).
- CI: Compose smoke (`docker compose up --build` from a clean checkout, reset e-mail through Mailpit, data kept after a restart and after `down` / `up`) and SonarCloud Analysis (`sonar-project.properties`, #181) were added next to Contract CI, App CI and E2E smoke (Section 2.1).

## What changed since Sprint 2

- Contract v0.4.0 to v0.7.0, additive only: subscription category and free-trial end, monthly budget, dashboard split by category, 12-month forecast (also the payment calendar), what-if simulation, rule-based insights, reminder settings, local accounts (register, login, current user), forgot password (request a reset link, set a new password).
- Storage: SQLite (`node:sqlite`) behind the repository interfaces; the in-memory repositories remain for tests and quick local runs.
- Identity: local accounts (scrypt password hashes, HS256 session tokens) replace the test-token stub for real use; the Sprint 1 test tokens are accepted only while `AUTH_TEST_TOKENS` is on (default: on, except with `NODE_ENV=production`).
- Password reset (#138, contract v0.7.0): `POST /auth/forgot-password` and `POST /auth/reset-password`, a one-time link by e-mail (30 minutes), migration v4. Section 5.6 shows the flow, Section 7 the new table.
- Reminders: a scheduler in the API process, a Mailer (SMTP or log) and browser notifications in the frontend.
- Deployment: one Docker image serves the API and the built UI; Docker Compose adds Mailpit; Render and Fly.io configurations; App CI next to Contract CI.
- One-click add (#80): the add form can be prefilled from a built-in list of popular services. It is frontend-only: the subscription is created with the normal `POST /subscriptions`, and no logos or prices are stored. Which fields the list prefills is defined by the SRS addendum (US-14).
- Operational routes (`GET /health`, static UI, CORS, security headers) sit outside the contract.

## 1. C4 Level 1: System Context

```mermaid
flowchart TB
    User(["<b>User</b><br/>[Person]<br/>Tracks subscriptions in TRY/USD/EUR,<br/>uses EN or TR interface"])
    System["<b>Subscription Tracking System</b><br/>[Software System]<br/>Subscriptions, budget, forecast, insights,<br/>reminders, local accounts, TR/EN i18n"]
    FX["<b>Mock Exchange Rate Service</b><br/>[External system, stub]<br/>Fixed TRY/USD/EUR rates<br/>(fixture sprint-1-fixed-v2)"]
    Mail["<b>E-mail Server</b><br/>[External system, SMTP]<br/>Mailpit in the demo,<br/>a provider's SMTP server for real mail"]

    User -->|"manages subscriptions, selects language<br/>and base currency [HTTP/HTTPS, see note]"| System
    System -->|"requests rates"| FX
    System -->|"sends reminder e-mails [SMTP]"| Mail
    Mail -.->|"delivers e-mail"| User
```

Note: the OpenAPI server entry is `http://localhost:8000` (planned local address), so local development runs over plain HTTP. On a hosting platform the public address and HTTPS are provided by the platform.

Identity is part of the system now (local accounts, Section 3 and 5.4). The Sprint 1 test tokens (`test-token-user-1`, `test-token-user-2`) remain for development and tests only and are switched off with `NODE_ENV=production` (Section 8).

Browser notifications are shown by the frontend on the user's device and need no external system.

Out of scope for this release: payments, live banking data, an external identity provider, a live FX API and e-mail verification.

## 2. C4 Level 2: Containers

```mermaid
flowchart TB
    User(["<b>User</b><br/>[Person]"])

    subgraph SYS ["Subscription Tracking System"]
        direction TB
        Web["<b>Web Frontend</b><br/>[Container: React + Vite + TypeScript]<br/>EN/TR UI, sign-in, dashboard, budget,<br/>forecast and calendar, reminder dialog,<br/>browser notifications, one-click add from a<br/>built-in list of popular services (no API),<br/>sends Accept-Language (exactly tr-TR or en-US),<br/>session token in the browser"]
        Api["<b>REST API</b><br/>[Container: Node.js 22.13+ + Express 5 + TypeScript]<br/>Implements api/openapi.yaml v0.7.0.<br/>Accounts and tokens, validation, business rules,<br/>conversion, forecast, insights, reminder scheduler,<br/>localized errors. Also serves the built UI<br/>and GET /health"]
        Db[("<b>Data Store</b><br/>[Container: SQLite file via node:sqlite (DB_PATH);<br/>in-memory repositories without DB_PATH]<br/>users, accounts, password resets, subscriptions,<br/>budgets, reminder settings and sent reminders")]
    end

    FX["<b>Mock Exchange Rate Service</b><br/>[stub behind an interface]"]
    Mail["<b>E-mail Server</b><br/>[SMTP, Mailpit in the demo]"]

    User -->|"uses [HTTP/HTTPS]"| Web
    Web -->|"JSON<br/>Authorization: Bearer<br/>Accept-Language: tr-TR or en-US"| Api
    Api -->|"reads/writes"| Db
    Api -->|"gets rates"| FX
    Api -->|"sends reminder e-mails (SMTP_URL)"| Mail
```

Technology decisions: the stack follows the Sprint 2 scaffold proposed by Furkan. The repositories sit behind interfaces, so only `src/backend/src/db/` changes if the database engine is replaced (a PostgreSQL implementation would be one more class, as `database.md` says). Without `DB_PATH` the API uses the in-memory repositories (tests and quick local runs); with `DB_PATH` it uses SQLite with numbered migrations recorded in `schema_version`.

### 2.1 Deployment

```mermaid
flowchart LR
    Browser(["User's browser"])
    subgraph Host ["Hosting platform (Render: render.yaml, Fly.io: fly.toml) or Docker Compose"]
        subgraph Container ["App container (Dockerfile, node:22-alpine, non-root)"]
            App["REST API + built UI (STATIC_DIR=frontend/dist)<br/>port 8000, GET /health"]
        end
        Vol[("Persistent volume or disk<br/>/data/subscriptions.db")]
        Mailpit["Mailpit (docker-compose only)<br/>SMTP 1025, web UI 8025"]
    end
    Browser -->|"HTTP locally, HTTPS on the hosting platform"| App
    App -->|"DB_PATH"| Vol
    App -->|"SMTP_URL"| Mailpit
```

Decisions (closing the Sprint 2 [TBD] items on hosting, persistence and the Docker approach, owner Mona, PR #94):

- **Docker approach:** the API serves the built UI (`STATIC_DIR`), so UI and API share one origin in one container. No reverse proxy and no CORS setup are needed. In development and preview the Vite proxy forwards the API calls to the API (`VITE_API_URL`).
- **Persistence:** SQLite on a volume or disk mounted at `/data` (`sts-data` in Docker Compose, a disk in `render.yaml`, a mount in `fly.toml`).
- **Hosting:** the repository contains configurations for Render (`render.yaml`) and Fly.io (`fly.toml`); the steps are in `docs/sprint-3/deployment.md`. The live setup (including the persistent disk at `/data`) belongs to the deployment task (Mona) and is not claimed here.
- **CI:** Contract CI validates `api/openapi.yaml`. App CI builds and tests backend and frontend with a 50% coverage gate, builds the image and runs a Docker smoke test (see `.github/workflows/app-ci.yml`). Compose smoke checks the single-command start and the persistence in the `sts-data` volume (`.github/workflows/compose-smoke.yml`), E2E smoke runs the browser smoke test against the production build, and SonarCloud Analysis runs on pushes and pull requests to `main` (`.github/workflows/sonarcloud.yml`).

### 2.2 Configuration (environment variables, `config.ts`)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `8000` | Port of the API (the contract's local server address). |
| `HOST` | `0.0.0.0` | Interface to bind, so the API is reachable from outside a container. |
| `CORS_ORIGINS` | none | Comma-separated origins allowed to call the API from a browser on another origin. Not needed when the API serves the UI. |
| `STATIC_DIR` | unset (API only) | Folder of the built UI (`frontend/dist` in the image). |
| `DB_PATH` | unset (in-memory) | SQLite file, `/data/subscriptions.db` in the image. |
| `SMTP_URL` | unset (e-mails go to the log) | SMTP server for reminder and password reset e-mails, e.g. `smtp://mailpit:1025`. |
| `MAIL_FROM` | built-in default sender | Sender of reminder e-mails. |
| `REMINDER_INTERVAL_MINUTES` | `60` | Minutes between reminder runs, a whole number from 0 to 1440; `0` switches the scheduler off. |
| `APP_URL` | `http://localhost:<PORT>` | Public address of the app, used for the link in password reset e-mails. |
| `JWT_SECRET` | unset (random per start) | Signs session tokens, at least 32 characters, kept as a platform secret. |
| `AUTH_TEST_TOKENS` | `off` when `NODE_ENV=production`, otherwise `on` | `on` or `off`; accepts the Sprint 1 test tokens. |
| `NODE_ENV` | set by the deployment | `production` switches the test tokens off. |

Invalid values (port, interval, `JWT_SECRET` shorter than 32 characters, `AUTH_TEST_TOKENS` other than `on`/`off`) stop the server at start-up with an error message.

Frontend build settings (`.env.example`): `VITE_API_BASE` (empty = same origin; set it only if UI and API run on different origins, and then add the UI origin to `CORS_ORIGINS`), `VITE_API_URL` (target of the Vite dev/preview proxy, default `http://localhost:8000`) and `VITE_API_TOKEN` (a Sprint 1 test token for development only).

## 3. C4 Level 3: Components of the REST API

```mermaid
flowchart TB
    Client["Web Frontend"]

    subgraph API ["REST API container"]
        direction TB
        Ops["<b>Operational routes</b><br/>security headers, optional CORS,<br/>GET /health, static UI<br/>(outside the contract)"]
        Loc["<b>Locale Resolver</b><br/>Accept-Language: tr-TR/en-US,<br/>default en-US, else 400"]
        PubC["<b>Public Auth Controller</b><br/>POST /auth/register, /auth/login,<br/>/auth/forgot-password, /auth/reset-password<br/>(no token, own JSON parsing)"]
        AuthF["<b>Auth Filter</b><br/>Bearer token check, 401 if<br/>missing, unknown, altered or expired"]
        MeC["<b>Me Controller</b><br/>GET /auth/me"]
        SubC["<b>Subscriptions Controller</b><br/>list, create, get, update, delete"]
        DashC["<b>Dashboard Controller</b><br/>summary, forecast,<br/>simulation, insights"]
        BudC["<b>Budget Controller</b><br/>get, set, delete budget"]
        NotC["<b>Notification Controller</b><br/>settings, test e-mail"]
        Val["<b>Request Validator</b><br/>schema rules for every request,<br/>query parameters and credentials"]
        AuthS["<b>Auth Service</b><br/>register, login, current user,<br/>password reset, failed-login limit"]
        Tok["<b>Token Service</b><br/>HS256 JWT: issue, verify"]
        Pwd["<b>Password hashing</b><br/>scrypt, salted,<br/>constant-time check"]
        SubS["<b>Subscription Service</b><br/>uniqueness per user, status changes,<br/>price history"]
        Norm["<b>Name Normalizer</b><br/>trim + lower case<br/>(locale-independent)"]
        DashS["<b>Dashboard Service</b><br/>ACTIVE only, yearly / 12, convert, sum,<br/>round half up; byCategory, budget status,<br/>forecast, simulation"]
        InsS["<b>Insight Service</b><br/>rule-based suggestions"]
        BudS["<b>Budget Service</b><br/>one budget per user"]
        NotS["<b>Notification Service</b><br/>settings, test e-mail,<br/>reminder run"]
        Sched["<b>Payment Schedule</b><br/>monthly, yearly and month-end<br/>payment days (domain/schedule.ts)"]
        Rates["<b>Exchange Rate Provider</b><br/>interface + fixed-rate stub"]
        Repos["<b>Repositories</b><br/>Subscription, Budget, Notification, Account,<br/>Password Reset; in-memory and SQLite, scoped by user"]
        Mailer["<b>Mailer</b><br/>interface: SMTP (nodemailer)<br/>or log"]
        Job["<b>Reminder Scheduler</b><br/>runs at start-up and every<br/>REMINDER_INTERVAL_MINUTES"]
        Err["<b>Problem Mapper</b><br/>stable error code, localized title and detail,<br/>500 without internals"]
    end

    Db[("Data Store")]
    Mail["E-mail Server"]

    Client --> Ops
    Client --> Loc
    Loc --> PubC
    Loc --> AuthF
    PubC --> Val
    PubC --> AuthS
    AuthS --> Pwd
    AuthS --> Tok
    AuthS --> Repos
    AuthS --> Mailer
    AuthF --> Tok
    AuthF --> MeC
    AuthF --> SubC
    AuthF --> DashC
    AuthF --> BudC
    AuthF --> NotC
    MeC --> AuthS
    SubC --> Val
    SubC --> SubS
    DashC --> Val
    DashC --> DashS
    DashC --> InsS
    BudC --> Val
    BudC --> BudS
    NotC --> Val
    NotC --> NotS
    SubS --> Norm
    SubS --> Repos
    DashS --> Repos
    DashS --> Rates
    DashS --> Sched
    InsS --> Repos
    InsS --> Rates
    BudS --> Repos
    NotS --> Repos
    NotS --> Sched
    NotS --> Mailer
    Job --> NotS
    Repos --> Db
    Mailer --> Mail
    Loc -.->|"400"| Err
    AuthF -.->|"401"| Err
    PubC -.->|"on error"| Err
    SubC -.->|"on error"| Err
    DashC -.->|"on error"| Err
    BudC -.->|"on error"| Err
    NotC -.->|"on error"| Err
```

Order of checks (decided on PR #39 and unchanged for the existing operations): operational routes (`/health`, UI) need neither locale nor token. For the API, the Locale Resolver comes first: an unsupported `Accept-Language` returns 400 with the default English message even if the token is also bad. The four public routes (`register`, `login`, `forgot-password`, `reset-password`) then parse and validate their own body (400, localized). Every other route goes through the Auth Filter next: a valid language with a missing or bad token returns a localized 401, and only after that the body is parsed and validated (400), the resource is looked up (404) and uniqueness is checked (409). `login` adds 401 for wrong credentials and 429 after 5 failed attempts. The contract does not define this order; it follows the implementation and the QA test cases.

Auth Filter detail: `TokenAuth` verifies the session token of a local account (HS256, issuer, subject, expiry) and, only while `AUTH_TEST_TOKENS` is on, the two Sprint 1 test tokens. A token issued before the account's last password reset is rejected with 401 (the filter compares the token's `iat` with `accounts.password_changed_at`). A token whose account no longer exists (for example after the server lost or reset its database) is also rejected with 401, so the frontend shows the sign-in screen instead of an empty workspace. The Sprint 2 `AuthStub` interface is the abstraction the filter depends on.

## 4. UML Class Diagrams

### 4.1 Domain and service layer

```mermaid
classDiagram
    class Subscription {
        +String id
        +String name
        +BigDecimal price
        +Currency currency
        +BillingCycle billingCycle
        +Instant renewalDate
        +SubscriptionStatus status
        +Category category
        +Instant trialEndsAt
        +monthlyPrice() BigDecimal
    }
    class Currency {
        <<enumeration>>
        TRY
        USD
        EUR
    }
    class BillingCycle {
        <<enumeration>>
        MONTHLY
        YEARLY
    }
    class SubscriptionStatus {
        <<enumeration>>
        ACTIVE
        PAUSED
        CANCELLED
    }
    class Category {
        <<enumeration>>
        VIDEO
        MUSIC
        GAMING
        SOFTWARE
        CLOUD
        NEWS
        EDUCATION
        FITNESS
        OTHER
    }
    class Budget {
        +BigDecimal amount
        +Currency currency
    }
    class BudgetStatus {
        +BigDecimal limit
        +BigDecimal spent
        +BigDecimal remaining
        +BigDecimal usedPercent
        +BudgetLevel status
    }
    class BudgetLevel {
        <<enumeration>>
        OK
        WARNING
        EXCEEDED
    }
    class PriceChange {
        +String subscriptionId
        +BigDecimal oldPrice
        +BigDecimal newPrice
        +Currency currency
        +Instant changedAt
    }
    class DashboardSummary {
        +BigDecimal totalMonthlyExpense
        +Currency baseCurrency
        +int activeSubscriptionsCount
        +BigDecimal totalYearlyExpense
        +List~CategoryTotal~ byCategory
        +BudgetStatus budget
    }
    class CategoryTotal {
        +Category category
        +BigDecimal monthlyTotal
        +int count
    }
    class Insight {
        +InsightType type
        +List~String~ subscriptionIds
        +BigDecimal amount
        +Currency baseCurrency
        +Date date "TRIAL_ENDING only"
        +Category category
        +BigDecimal oldPrice
        +BigDecimal newPrice
        +Currency currency
        +BigDecimal sharePercent "HIGH_SHARE only"
    }
    class InsightType {
        <<enumeration>>
        TRIAL_ENDING
        BUDGET_EXCEEDED
        PRICE_INCREASE
        SAME_CATEGORY
        HIGH_SHARE
    }
    class NewSubscription {
        <<request>>
        +String name
        +BigDecimal price
        +Currency currency
        +BillingCycle billingCycle
        +Instant renewalDate
        +Category category
        +Instant trialEndsAt
    }
    class UpdateSubscription {
        <<request>>
        +String name
        +BigDecimal price
        +Currency currency
        +BillingCycle billingCycle
        +Instant renewalDate
        +SubscriptionStatus status
        +Category category
        +Instant trialEndsAt
    }
    class Problem {
        +String type
        +String title
        +int status
        +String code
        +String detail
        +String instance
    }
    class SubscriptionService {
        +create(userId, NewSubscription) Subscription
        +get(userId, id) Subscription
        +list(userId, status) List~Subscription~
        +update(userId, id, UpdateSubscription) Subscription
        +delete(userId, id) void
    }
    class DashboardService {
        +summary(userId, baseCurrency) DashboardSummary
        +forecast(userId, baseCurrency, months) Forecast
        +simulate(userId, baseCurrency, excludeIds) Simulation
    }
    class InsightService {
        +insights(userId, baseCurrency) List~Insight~
    }
    class BudgetService {
        +get(userId) Budget
        +set(userId, Budget) Budget
        +delete(userId) void
    }
    class NameNormalizer {
        +normalize(String name) String
    }
    class SubscriptionRepository {
        <<interface>>
        +findByUser(userId, status) List~Subscription~
        +findById(userId, id) Subscription
        +existsByNormalizedName(userId, normalized, excludeId) boolean
        +nextId() String
        +save(userId, Subscription) Subscription
        +delete(userId, id) boolean
        +recordPriceChange(userId, PriceChange) void
        +clearPriceChange(userId, subscriptionId) void
        +findPriceChanges(userId) List~PriceChange~
    }
    class BudgetRepository {
        <<interface>>
        +find(userId) Budget
        +save(userId, Budget) Budget
        +delete(userId) boolean
    }
    class ExchangeRateProvider {
        <<interface>>
        +rate(from Currency, to Currency) BigDecimal
    }
    class FixedRateProvider

    note for FixedRateProvider "Fixture sprint-1-fixed-v2, TRY per 1 unit: TRY 1, USD 50, EUR 56"
    note for ExchangeRateProvider "rate(from, to) = rate[from] / rate[to]"
    note for DashboardService "ACTIVE only. YEARLY price / 12. No intermediate rounding. Round the final total to 2 decimals, half up. The forecast places a YEARLY price in its renewal month in full and skips payments before trialEndsAt. Method names, and which service holds forecast, simulation and insights, are illustrative and not checked against the code."
    note for Subscription "trialEndsAt is optional. category defaults to OTHER."
    note for SubscriptionRepository "Uniqueness of (userId, normalized name) is also enforced atomically by UNIQUE (user_id, name_key) in the database."

    Subscription --> Currency
    Subscription --> BillingCycle
    Subscription --> SubscriptionStatus
    Subscription --> Category
    Budget --> Currency
    BudgetStatus --> BudgetLevel
    DashboardSummary --> Currency
    DashboardSummary --> CategoryTotal
    DashboardSummary --> BudgetStatus
    Insight --> InsightType
    SubscriptionService ..> NewSubscription
    SubscriptionService ..> UpdateSubscription
    SubscriptionService --> SubscriptionRepository
    SubscriptionService --> NameNormalizer
    DashboardService --> SubscriptionRepository
    DashboardService --> BudgetRepository
    DashboardService --> ExchangeRateProvider
    InsightService --> SubscriptionRepository
    InsightService --> BudgetRepository
    InsightService --> ExchangeRateProvider
    BudgetService --> BudgetRepository
    SubscriptionRepository ..> PriceChange
    ExchangeRateProvider <|.. FixedRateProvider
```

### 4.2 Accounts, notifications and persistence

```mermaid
classDiagram
    class AuthService {
        +register(email, password) AuthResult
        +login(email, password) AuthResult
        +requestPasswordReset(email, locale) void
        +resetPassword(token, password) AuthResult
        +me(userId) CurrentUser
    }
    class TokenService {
        +issue(userId, notBefore) IssuedToken
        +verify(token) UserId
    }
    class Account {
        +String userId
        +String email
        +String passwordHash
        +Instant createdAt
        +Instant passwordChangedAt
    }
    class AccountRepository {
        <<interface>>
        +findByEmail(email) Account
        +findByUserId(userId) Account
        +create(Account) void
        +updatePassword(userId, hash, changedAt) void
    }
    class PasswordResetRepository {
        <<interface>>
        +create(PasswordReset) void
        +consume(tokenHash, now) UserId
        +deleteForUser(userId) void
    }
    class AuthStub {
        <<interface>>
        +resolveUser(token) UserId
    }
    class TokenAuth
    class AuthFilter
    class NotificationSettings {
        +String email
        +boolean emailEnabled
        +List~int~ daysBefore
        +Locale locale
    }
    class DueReminder {
        +ReminderKind kind
        +String subscriptionId
        +String name
        +Date dueDate
        +int daysBefore
        +BigDecimal price
        +Currency currency
    }
    class ReminderKind {
        <<enumeration>>
        PAYMENT
        TRIAL_END
    }
    class NotificationService {
        +get(userId, locale) NotificationSettings
        +save(userId, settings, locale) NotificationSettings
        +sendTest(userId, locale) TestResult
        +runOnce() ReminderRunResult
    }
    class NotificationRepository {
        <<interface>>
        +find(userId) NotificationSettings
        +save(userId, NotificationSettings) NotificationSettings
        +listEmailEnabled() List~UserSettings~
        +wasSent(SentReminderKey) boolean
        +markSent(SentReminderKey, sentAt) void
    }
    class Mailer {
        <<interface>>
        +transport smtp or log
        +send(Mail) void
    }
    class SmtpMailer
    class LogMailer
    class ReminderScheduler

    note for AuthService "Same 401 and a dummy hash check for an unknown e-mail. After 5 failed sign-ins for an e-mail within 15 minutes: 429 until the 15 minutes are over. The counter is kept in memory."
    note for TokenService "HS256 JWT with iss, sub, iat, exp (7 days). Secret from JWT_SECRET, at least 32 characters. notBefore keeps iat from being earlier than the last password change."
    note for PasswordResetRepository "Stores only the SHA-256 of the link token. consume marks it used and returns the user, or nothing if it is unknown, used or expired."
    note for TokenAuth "Verifies session tokens; accepts the two Sprint 1 test tokens only while AUTH_TEST_TOKENS is on, and rejects tokens issued before the account's last password change. That it implements AuthStub is an assumption. Method names in this diagram are illustrative."
    note for NotificationService "runOnce: at most one e-mail per user and run; a reminder is marked as sent only after a successful send, so a failed send is retried by the next run."
    note for DueReminder "Illustrative: the fields only show what a reminder e-mail needs."
    note for ReminderScheduler "Implemented in server.ts: one run at start-up, then every REMINDER_INTERVAL_MINUTES; a run never overlaps the previous one."
    note for AccountRepository "In-memory and SQLite implementations; the e-mail is unique regardless of letter case (email_key)."

    AuthService --> AccountRepository
    AuthService --> TokenService
    AuthService --> PasswordResetRepository
    AuthService --> Mailer
    AccountRepository ..> Account
    AuthStub <|.. TokenAuth
    TokenAuth --> TokenService
    AuthFilter --> AuthStub
    NotificationService --> NotificationRepository
    NotificationService --> SubscriptionRepository
    NotificationService --> Mailer
    NotificationService ..> DueReminder
    NotificationRepository ..> NotificationSettings
    DueReminder --> ReminderKind
    Mailer <|.. SmtpMailer
    Mailer <|.. LogMailer
    ReminderScheduler --> NotificationService
```

`SubscriptionRepository`, `BudgetRepository`, `AccountRepository`, `PasswordResetRepository` and `NotificationRepository` each have an in-memory and a SQLite implementation (`InMemory...Repository`, `Sqlite...Repository`). The services depend only on the interfaces.

## 5. UML Sequence Diagrams

### 5.1 Create subscription (POST /subscriptions)

```mermaid
sequenceDiagram
    actor U as User
    participant W as Web Frontend
    participant A as REST API
    participant S as Subscription Service
    participant N as Name Normalizer
    participant R as Repository

    U->>W: Fill form (name, price, currency, cycle, renewal date, optional category and trial end)
    W->>A: POST /subscriptions (Bearer, Accept-Language)
    alt unsupported Accept-Language
        A-->>W: 400 Problem (default English message)
    else token missing or invalid
        A-->>W: 401 Problem (localized)
    else body invalid (price, currency, blank name, category, trial end)
        A-->>W: 400 Problem (localized)
    else valid
        A->>S: create(userId, request)
        S->>N: normalize(name)
        N-->>S: trimmed, lower-cased name
        S->>R: existsByNormalizedName(userId, normalized)
        alt name already used by this user
            R-->>S: true
            S-->>A: DuplicateSubscription
            A-->>W: 409 Problem
        else name is free
            R-->>S: false
            S->>R: save(userId, subscription, status ACTIVE)
            R-->>S: saved
            S-->>A: Subscription
            A-->>W: 201 Subscription + Location header
        end
    end
    W-->>U: Updated list or localized error message
```

### 5.2 Dashboard summary (GET /dashboard/summary)

```mermaid
sequenceDiagram
    actor U as User
    participant W as Web Frontend
    participant A as REST API
    participant D as Dashboard Service
    participant R as Repository
    participant B as Budget Repository
    participant X as Exchange Rate Provider

    U->>W: Open dashboard / choose base currency
    W->>A: GET /dashboard/summary?baseCurrency=USD (Bearer, Accept-Language)
    Note over A,D: baseCurrency is optional, defaults to TRY
    alt unsupported Accept-Language
        A-->>W: 400 Problem (default English message)
    else token missing or invalid
        A-->>W: 401 Problem (localized)
    else unsupported baseCurrency
        A-->>W: 400 Problem (localized)
    else valid
        A->>D: summary(userId, baseCurrency)
        D->>R: findByUser(userId, ACTIVE)
        R-->>D: subscriptions (possibly none)
        loop each returned subscription
            D->>D: monthly amount = price (MONTHLY) or price / 12 (YEARLY)
            D->>X: rate(currency, baseCurrency)
            X-->>D: fixed rate
            D->>D: add converted amount to the total and to its category (no intermediate rounding)
        end
        D->>D: round totals to 2 decimals, half up, and the yearly total = exact monthly x 12, rounded once
        opt the user has set a budget
            D->>B: find(userId)
            B-->>D: budget
            D->>D: convert the limit: OK, WARNING from 80 percent, EXCEEDED above the limit
        end
        Note over D: no ACTIVE subscriptions gives total 0, count 0 and no categories
        D-->>A: DashboardSummary
        A-->>W: 200 {totalMonthlyExpense, baseCurrency, activeSubscriptionsCount, totalYearlyExpense, byCategory, budget (only when set)}
    end
    W-->>U: Totals, categories and budget status (TR/EN number format) or localized error
```

### 5.3 Update or delete subscription (PATCH/DELETE /subscriptions/{id})

```mermaid
sequenceDiagram
    actor U as User
    participant W as Web Frontend
    participant A as REST API
    participant S as Subscription Service
    participant R as Repository

    U->>W: Edit or delete a subscription
    W->>A: PATCH or DELETE /subscriptions/{id} (Bearer, Accept-Language)
    alt unsupported Accept-Language
        A-->>W: 400 Problem (default English message)
    else token missing or invalid
        A-->>W: 401 Problem (localized)
    else PATCH body invalid (empty body, bad price, currency, blank name, status)
        A-->>W: 400 Problem (localized)
    else valid
        A->>S: update or delete(userId, id, ...)
        S->>R: findById(userId, id)
        alt not found or owned by another user
            R-->>S: none
            S-->>A: NotFound
            A-->>W: 404 Problem
        else found
            opt PATCH changes name
                S->>R: existsByNormalizedName(userId, normalized, excludeId = id)
            end
            alt name conflict (PATCH only)
                S-->>A: DuplicateSubscription
                A-->>W: 409 Problem
            else no conflict
                S->>R: save or delete
                S-->>A: result
                A-->>W: 200 Subscription (PATCH) or 204 no body (DELETE)
            end
        end
    end
    W-->>U: Refreshed list or localized error message
```

### 5.4 Sign in (POST /auth/login)

```mermaid
sequenceDiagram
    actor U as User
    participant W as Web Frontend
    participant A as REST API
    participant S as Auth Service
    participant R as Account Repository
    participant T as Token Service

    U->>W: Enter e-mail and password
    W->>A: POST /auth/login (Accept-Language, no token)
    alt unsupported Accept-Language
        A-->>W: 400 Problem (default English message)
    else body invalid (e-mail format, password 8 to 128 characters, unknown field)
        A-->>W: 400 Problem (localized)
    else valid
        A->>S: login(email, password)
        alt 5 failed sign-ins for this e-mail within 15 minutes
            S-->>A: TooManyAttempts
            A-->>W: 429 Problem (localized)
        else attempts left
            S->>R: findByEmail(email)
            alt account exists
                S->>S: verify password (scrypt, constant time)
            else unknown e-mail
                S->>S: verify against a dummy hash (same duration)
            end
            alt wrong password or unknown e-mail
                S->>S: count the failed attempt
                S-->>A: InvalidCredentials
                A-->>W: 401 Problem (same answer in both cases)
            else correct
                S->>S: clear the failed attempts
                S->>T: issue(userId)
                T-->>S: token and expiry (7 days)
                S-->>A: token, expiresAt, user
                A-->>W: 200 {token, expiresAt, user}
            end
        end
    end
    W-->>U: Signed in (token kept in the browser) or localized error
```

### 5.5 Reminder run (server-side job)

```mermaid
sequenceDiagram
    participant J as Reminder Scheduler
    participant N as Notification Service
    participant NR as Notification Repository
    participant SR as Subscription Repository
    participant M as Mailer
    participant E as E-mail Server

    J->>N: runOnce() at start-up and every REMINDER_INTERVAL_MINUTES
    N->>NR: listEmailEnabled()
    NR-->>N: users with e-mail reminders on
    loop each user
        N->>SR: findByUser(userId, ACTIVE)
        SR-->>N: subscriptions
        N->>N: find payments and trial ends exactly 1, 3 or 7 days ahead (as chosen), and while a trial runs only its end is reminded, not the payments before it
        N->>NR: wasSent(reminder) for each one
        alt nothing new is due
            N->>N: next user
        else new reminders are due
            N->>M: send one e-mail in the user's language
            M->>E: SMTP (or the log without SMTP_URL)
            alt sent
                N->>NR: markSent(each reminder)
            else the mail server fails
                N->>N: log the failure, mark nothing as sent, retry in the next run
            end
        end
    end
    N-->>J: users, e-mails, reminders, failures
```

Browser notifications do not use the server: the frontend shows them on that device while the app is open, once per item and day, after the user allowed them. In a browser that provides the Web Locks API only one tab delivers an item (#160); without it the rule applies per page, so two tabs of the same browser can both show it. Under the lock a tab also checks a record of delivered reminders in IndexedDB (database `sts-notify`, `src/frontend/src/lib/sharedMarks.ts`, #195), because the localStorage copies of two tabs can differ for a moment, for example after an account switch; without IndexedDB it falls back to the localStorage map (`docs/sprint-3/reminders.md`).

### 5.6 Forgot password and reset (POST /auth/forgot-password, POST /auth/reset-password)

```mermaid
sequenceDiagram
    actor U as User
    participant W as Web Frontend
    participant A as REST API
    participant S as Auth Service
    participant P as Password Reset Repository
    participant R as Account Repository
    participant M as Mailer

    U->>W: Forgot password, enter the e-mail
    W->>A: POST /auth/forgot-password (Accept-Language, no token)
    alt e-mail format invalid
        A-->>W: 400 Problem (localized)
    else valid
        A->>S: requestPasswordReset(email, locale)
        alt 3 requests for this e-mail within 15 minutes already
            S-->>A: nothing to send
        else request allowed
            S->>R: findByEmail(email)
            opt account exists
                S->>S: make a random token, keep only its SHA-256
                S->>P: create(tokenHash, userId, expiresAt = now + 30 minutes)
                S-)M: send the link APP_URL/?reset=token (in the background)
            end
        end
        A-->>W: 202 without a body (same answer in every case)
    end
    W-->>U: If an account exists, a link is on its way
    U->>W: Open the link, enter the new password twice
    W->>A: POST /auth/reset-password {token, password}
    alt body missing, token not a string, or password rules broken
        A-->>W: 400 INVALID_INPUT (localized)
    else valid
        A->>S: resetPassword(token, password)
        S->>P: consume(SHA-256 of token, now)
        alt malformed, unknown, used or expired
            S-->>A: InvalidResetToken
            A-->>W: 400 INVALID_RESET_TOKEN (Request a new link)
        else token accepted
            S->>P: deleteForUser(userId) (other links stop working)
            S->>S: hash the new password (scrypt)
            S->>P: deleteForUser(userId) again (a link made meanwhile also stops)
            S->>R: updatePassword(userId, hash, changedAt = next whole second, at least 1 s after the previous change)
            S->>S: clear the failed sign-in counter of the e-mail
            S-->>A: new token, expiresAt, user
            A-->>W: 200 {token, expiresAt, user}
        end
    end
    W-->>U: Signed in with the new password, or the invalid link message
```

Sessions issued before `password_changed_at` get 401 from the Auth Filter, so a stolen session ends with the reset. A sign-in with the old password that was being checked during the reset is refused as well (`docs/sprint-3/authentication.md`, section 8).

## 6. State machine: subscription status

```mermaid
stateDiagram-v2
    [*] --> ACTIVE: create (POST /subscriptions)
    ACTIVE --> PAUSED: PATCH status
    ACTIVE --> CANCELLED: PATCH status
    PAUSED --> ACTIVE: PATCH status
    PAUSED --> CANCELLED: PATCH status
    CANCELLED --> ACTIVE: PATCH status
    CANCELLED --> PAUSED: PATCH status
    ACTIVE --> [*]: DELETE (permanent)
    PAUSED --> [*]: DELETE (permanent)
    CANCELLED --> [*]: DELETE (permanent)
```

**Decided:** in release 1 any status can change to any other status (Q5, Section 9, item 8). The SRS owner (Berrin Şule, PO) confirmed on 20 December 2026 (comment on PR #197) that it stays as implemented, including `CANCELLED` to `ACTIVE` (Resume); a test exists (`api.test.ts`, PR #40). Only ACTIVE subscriptions count in the monthly total, the forecast, the simulation, the insights and the reminders. `CANCELLED` keeps the record; `DELETE` removes it and its price history.

## 7. Data model (ERD)

```mermaid
erDiagram
    users ||--o{ subscriptions : owns
    users ||--o| accounts : "signs in with"
    users ||--o{ password_resets : requested
    users ||--o| budgets : sets
    users ||--o{ price_changes : owns
    users ||--o| notification_settings : has
    users ||--o{ sent_reminders : received
    subscriptions ||--o| price_changes : "last price change"

    users {
        TEXT id PK "usr_ plus a UUID for accounts; test tokens use ids like user-1"
        TEXT created_at
    }
    accounts {
        TEXT user_id PK, FK
        TEXT email
        TEXT email_key UK "trim + lower case"
        TEXT password_hash "salted scrypt"
        TEXT password_changed_at "nullable, set by a password reset"
        TEXT created_at
    }
    password_resets {
        TEXT token_hash PK "SHA-256 of the link token"
        TEXT user_id FK
        TEXT created_at
        TEXT expires_at "30 minutes later"
        TEXT used_at "nullable"
    }
    subscriptions {
        TEXT id PK "SUB-8091"
        TEXT user_id FK
        TEXT name
        TEXT name_key "trim + lower case, UNIQUE with user_id"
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
    price_changes {
        TEXT subscription_id PK, FK
        TEXT user_id FK
        REAL old_price
        REAL new_price
        TEXT currency
        TEXT changed_at
    }
    budgets {
        TEXT user_id PK, FK
        REAL amount "CHECK > 0"
        TEXT currency
        TEXT updated_at
    }
    notification_settings {
        TEXT user_id PK, FK
        TEXT email "nullable"
        INTEGER email_enabled "0 or 1, needs an e-mail"
        TEXT days_before "for example 1,3,7"
        TEXT locale "tr-TR, en-US"
        TEXT updated_at
    }
    sent_reminders {
        TEXT user_id PK, FK
        TEXT subscription_id PK "no foreign key"
        TEXT kind PK "PAYMENT, TRIAL_END"
        TEXT due_date PK
        INTEGER days_before PK "1, 3, 7"
        TEXT sent_at
    }
    counters {
        TEXT name PK "subscription"
        INTEGER value "last id number"
    }
    schema_version {
        INTEGER version
    }
```

The exact DDL is the single source in `src/backend/src/db/migrations.ts` (v1 core tables, v2 reminders, v3 accounts, v4 password reset). Details: `docs/sprint-3/database.md`, `reminders.md` and `authentication.md`.

**How the Sprint 3 plan entities map to the schema** (the plan asked for categories, trials, payment calendar, templates, savings rules and scenario results):

| Planned entity | Where it lives |
|---|---|
| Categories | Column `subscriptions.category` (fixed list of 9, default OTHER); no separate table |
| Trials | Column `subscriptions.trial_ends_at` (nullable) |
| Payment calendar | Computed from the subscriptions by the forecast; not stored |
| Reminders | Tables `notification_settings` and `sent_reminders` |
| Templates (one-click add) | A built-in list in the frontend; not stored (US-14) |
| Savings rules | Rule-based insights computed on request; only `price_changes` is stored for the price-increase rule |
| Scenario results | Computed on request, never stored |

**Not stored by design:**

- Monthly and yearly totals, category totals, budget status, forecast, simulation and insights are computed on each request from the stored subscriptions, the budget and the fixed rates. A simulation never changes stored data.
- The exchange rates are fixed in code (fixture `sprint-1-fixed-v2`), not in the database.
- Session tokens are stateless JWTs and are not stored, so there is no server-side sign-out. A password reset ends older sessions through `accounts.password_changed_at` (Section 5.6).
- Browser notifications are shown by the frontend on the device and use no table.
- Passwords are never stored, only a salted scrypt hash. Reset link tokens are never stored either, only their SHA-256 (the e-mail holds the token).

**Personal data stored:** the user id, the account e-mail and its password hash, the SHA-256 of open reset links (valid 30 minutes, one use), the reminder e-mail address and the user's subscription data.

Other data rules: every query filters by `user_id`; `sent_reminders.subscription_id` has no foreign key so the history survives a deleted subscription; deleting a subscription removes its price history (`ON DELETE CASCADE`); deleting a user would remove all of their rows (`ON DELETE CASCADE`).

## 8. Accepted differences and known limitations (Sprint 3)

### 8.1 Differences between contract and implementation

| Item | Implementation | Decision |
|---|---|---|
| Operational routes | `GET /health` (200 `{"status":"ok"}`, 503 `{"status":"unavailable"}` when the database cannot be reached), static UI, CORS, security headers; they need neither locale nor token | Accepted. Deliberately outside the contract; documented here only. |
| 500 response | A failing SMTP server on `POST /notifications/test` returns a 500 problem (`INTERNAL_ERROR`) without internals. Other unexpected errors return the same kind of 500 problem | The test e-mail case is in the contract since v0.6.1 (`MailServerError`, `Problem.status` allows 500). The 500 for the other operations is not listed in the contract: accepted, open follow-up (Section 9, item 7). |
| Unknown routes | 404 problem with code `NOT_FOUND` | Accepted. Not listed in the contract. |
| Contract introduction | The first paragraph of `api/openapi.yaml` still uses Sprint 1 wording ("contract draft", "local Bearer-token stub"); the v0.6.0, v0.6.1 and v0.7.0 paragraphs describe the accounts, the 500 of the test e-mail and forgot password | Accepted, wording only. |

Further deliberate differences between the architecture and the integration are listed in `docs/sprint-3/mvp-integration.md`, section 7.

### 8.2 Known limitations of release 1

- **Accounts:** password reset exists (a one-time link by e-mail, 30 minutes, `docs/sprint-3/authentication.md` section 8). There is still no e-mail verification, password change while signed in, account deletion or server-side sign-out (a token stays valid for 7 days, or until the next password reset). The failed-sign-in counter and the reset e-mail limit (3 per address in 15 minutes) are kept in memory per process, so they restart with the server, and anyone can block an e-mail address for 15 minutes with 5 wrong attempts. The session token is kept in the browser's `localStorage`.
- **Test tokens:** they are on unless `NODE_ENV=production` or `AUTH_TEST_TOKENS=off`. After every deployment `curl <url>/subscriptions -H "Authorization: Bearer test-token-user-1"` must answer 401.
- **Secret:** without `JWT_SECRET` the server makes a random secret at each start, so all sign-ins end on a restart.
- **Storage:** one SQLite file means one API instance. Backup and restore are manual (`docs/sprint-3/database.md`, section 5): there is no backup command or endpoint and no automated restore test. The manual procedure is accepted for release 1 as a documented limitation (decision on #64). A restore drill was done once by hand with the app stopped, on Windows and not in Docker, and recorded on #85 (`docs/sprint-3/backend-test-report.md`, section 9). The Docker image installs the `sqlite3` program (Dockerfile), which the online `.backup` command in `database.md`, section 5, needs. A restore drill with that command inside Docker is not recorded in the documents checked for this update.
- **Reminders:** the job runs inside the API process, so the service has to keep running (`fly.toml` keeps one machine running). Delivery depends on the SMTP configuration; without `SMTP_URL` the e-mails (reminders and password reset links) are only written to the server log. Browser notifications only appear while the app is open in that browser.
- **Currency:** fixed mock rates (TRY 1, USD 50, EUR 56), not market rates.
- **Dependencies:** after #178 `npm audit` reports no vulnerabilities for the backend and the frontend (checked on `develop` at `07e5d12`). The 11 reported in Sprint 3 were all in development dependencies.

## 9. Open points

1. **Decided:** hosting, persistent database and Docker approach (Section 2.1): SQLite on a volume or disk, the API serves the UI, Render and Fly.io configurations, Docker Compose with Mailpit for local runs. Frontend and backend stack are decided (Section 2).
2. **Decided, out of scope:** ETag / `If-Match` / 412 optimistic locking. It is not in the OpenAPI contract and 412 is not in the `Problem.status` enum. If adopted later, bump the contract, add `ETag` to GET responses and a 412 branch in 5.3.
3. **Decided:** the check order (Section 3). QA test cases follow this order.
4. **Known limitation:** the contract accepts only the exact values `tr-TR` and `en-US` (400 otherwise), while browsers send values like `tr-TR,tr;q=0.9`. The frontend sets the header explicitly.
5. **Decided:** `renewalDate` stays `date-time`; the UI sends `T00:00:00Z` and shows the UTC day.
6. **Decided:** cross-origin handling. UI and API share one origin in production, so no CORS setup is needed. The API also has an optional CORS setting for a separately hosted frontend.
7. **[TBD] Contract follow-ups** (the 500 response and the `price` rule were already tracked in a separate issue in Sprint 2): the 500 of `POST /notifications/test` is documented since v0.6.1; still open are a generic 500 `INTERNAL_ERROR` response for the other operations, the `NOT_FOUND` code of unknown routes, and a `price` maximum with two decimal places (the contract only has a minimum of 0).
8. **Decided, confirmed by the SRS owner:** two questions from the Sprint 2 consultation notes (`docs/sprint-2/ece-consultation.md`, section F, status of 18 Nov 2026), owned by Berrin Şule for the SRS. Q4: the name uniqueness rule trims the name and lower-cases it (`trim().toLowerCase()`), so "İstanbul" and "istanbul" do not collide. Q5: in release 1 any status may change to any other status (Section 6). The SRS owner (Berrin Şule, PO) confirmed on 20 December 2026 (comment on PR #197) that both rules stay as implemented: for Q4 no locale-specific case folding in this release, for Q5 any status to any other status, including `CANCELLED` to `ACTIVE` (Resume). A test for each was added in PR #40 (`subscription-service.test.ts`, `api.test.ts`). If the SRS owner decides otherwise, the rule and its test change (for Q4 one line in `src/backend/src/domain/name-normalizer.ts`).
9. **[TBD]** Backup and restore: a backup and restore section in `deployment.md` for the Docker volume (Mona, requested on #64). The image has the `sqlite3` program now, but a restore drill inside Docker with the online `.backup` method is not recorded yet (Section 8.2).
10. Backlog mapping: the diagrams of Sprint 2 (C4 levels 1 to 3, class diagram, sequence diagrams 5.1 to 5.3) are delivered under issue #32 "[Arch] Create C4 Models & UML Diagrams". The ERD and the data management model are covered by #64. Mapping of individual sequence diagrams to implementation issues is added when those issues exist.
