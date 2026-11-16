# Sprint 2 Architecture: Subscription Tracking System

Owner: Ece Koçak (Lead Architect). Source of truth for the API: `api/openapi.yaml` (v0.4.0).
Items marked **[TBD]** need a team decision before the diagrams are final.

## 1. C4 Level 1: System Context

```mermaid
flowchart TB
    User(["<b>User</b><br/>[Person]<br/>Tracks subscriptions in TRY/USD/EUR,<br/>uses EN or TR interface"])
    System["<b>Subscription Tracking System</b><br/>[Software System]<br/>Subscription CRUD, monthly total<br/>in a chosen base currency, TR/EN i18n"]
    FX["<b>Mock Exchange Rate Service</b><br/>[External system, stub]<br/>Fixed TRY/USD/EUR rates<br/>(fixture sprint-1-fixed-v2)"]
    Auth["<b>Local Auth Stub</b><br/>[External system, stub]<br/>Validates Bearer test tokens"]

    User -->|"manages subscriptions, selects language<br/>and base currency [HTTP/HTTPS, see note]"| System
    System -->|"requests rates"| FX
    System -->|"validates Bearer token"| Auth
```

Note: the OpenAPI server entry is `http://localhost:8000` (planned local address), so local development runs over plain HTTP. HTTPS applies only if a hosting target is chosen (see Open points).

Out of scope for this release: payments, live banking data, real identity provider, live FX API, notification delivery.

## 2. C4 Level 2: Containers

```mermaid
flowchart TB
    User(["<b>User</b><br/>[Person]"])

    subgraph SYS ["Subscription Tracking System"]
        direction TB
        Web["<b>Web Frontend</b><br/>[Container: React + Vite + TypeScript]<br/>EN/TR UI, subscription forms,<br/>dashboard, sends Accept-Language<br/>(exactly tr-TR or en-US)"]
        Api["<b>REST API</b><br/>[Container: Node.js + Express + TypeScript]<br/>Implements api/openapi.yaml.<br/>Auth check, validation, business rules,<br/>currency conversion, localized errors"]
        Db[("<b>Subscription Store</b><br/>[Container: in-memory repository in Sprint 2,<br/>persistent database TBD]<br/>Subscriptions per user,<br/>name unique per user (normalized)")]
    end

    FX["<b>Mock Exchange Rate Service</b><br/>[stub behind an interface]"]
    Auth["<b>Local Auth Stub</b><br/>[documented local Bearer-token stub]"]

    User -->|"uses [HTTP/HTTPS]"| Web
    Web -->|"JSON<br/>Authorization: Bearer<br/>Accept-Language: tr-TR or en-US"| Api
    Api -->|"reads/writes"| Db
    Api -->|"gets rates"| FX
    Api -->|"validates token"| Auth
```

Technology decision: the stack above follows the Sprint 2 scaffold proposed by Furkan; the repository sits behind an interface, so a database can replace the in-memory store later.

Deployment context (for Mona): GitHub Actions validates `api/openapi.yaml` (Contract CI) and the app CI jobs from the Sprint 2 scaffold. In development the Vite proxy forwards `/subscriptions` and `/dashboard` to the API, so no CORS setup is needed locally. Mona to confirm the Sprint 2 pipeline and triggers and the Docker approach (reverse proxy or API serving the built UI). **[TBD]** Hosting target for the web frontend, API and database in Sprint 2/3.

## 3. C4 Level 3: Components of the REST API

```mermaid
flowchart TB
    Client["Web Frontend"]

    subgraph API ["REST API container"]
        direction TB
        AuthF["<b>Auth Filter</b><br/>Bearer token check<br/>401 if missing/unknown"]
        Loc["<b>Locale Resolver</b><br/>Accept-Language: tr-TR/en-US,<br/>default en-US, else 400"]
        SubC["<b>Subscriptions Controller</b><br/>list, create, get, update, delete"]
        DashC["<b>Dashboard Controller</b><br/>GET /dashboard/summary"]
        Val["<b>Request Validator</b><br/>schema rules, price, currency,<br/>billing cycle, renewal date,<br/>status filter, baseCurrency"]
        SubS["<b>Subscription Service</b><br/>uniqueness per user, status changes"]
        Norm["<b>Name Normalizer</b><br/>trim + locale-independent<br/>case folding"]
        DashS["<b>Dashboard Service</b><br/>ACTIVE only, yearly / 12,<br/>convert, sum, round half up"]
        Rates["<b>Exchange Rate Provider</b><br/>interface + fixed-rate stub"]
        Repo["<b>Subscription Repository</b><br/>data access, scoped by user"]
        Err["<b>Problem Mapper</b><br/>stable error code,<br/>localized title and detail"]
    end

    Db[("Subscription Store")]
    AuthStub["Local Auth Stub"]

    Client --> Loc
    Loc --> AuthF
    AuthF --> AuthStub
    AuthF --> SubC
    AuthF --> DashC
    SubC --> Val
    SubC --> SubS
    DashC --> Val
    DashC --> DashS
    SubS --> Norm
    SubS --> Repo
    DashS --> Repo
    DashS --> Rates
    Repo --> Db
    AuthF -.->|"401"| Err
    Loc -.->|"400"| Err
    SubC -.->|"on error"| Err
    DashC -.->|"on error"| Err
```

Order of checks: Locale Resolver first, then Auth Filter. An unsupported `Accept-Language` returns 400 with the default English message even if the token is also bad. A valid language with a bad token returns a localized 401. This follows the Sprint 2 scaffold; the contract does not define the order.

## 4. UML Class Diagram (domain and service layer)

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
    class DashboardSummary {
        +BigDecimal totalMonthlyExpense
        +Currency baseCurrency
        +int activeSubscriptionsCount
    }
    class NewSubscription {
        <<request>>
        +String name
        +BigDecimal price
        +Currency currency
        +BillingCycle billingCycle
        +Instant renewalDate
    }
    class UpdateSubscription {
        <<request>>
        +String name
        +BigDecimal price
        +Currency currency
        +BillingCycle billingCycle
        +Instant renewalDate
        +SubscriptionStatus status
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
    }
    class NameNormalizer {
        +normalize(String name) String
    }
    class SubscriptionRepository {
        <<interface>>
        +findByUser(userId, status) List~Subscription~
        +findById(userId, id) Subscription
        +existsByNormalizedName(userId, normalized, excludeId) boolean
        +save(Subscription) Subscription
        +delete(userId, id) void
    }
    class ExchangeRateProvider {
        <<interface>>
        +rate(from Currency, to Currency) BigDecimal
    }
    class FixedRateProvider
    class AuthFilter
    class AuthStub {
        <<interface>>
        +resolveUser(token) UserId
    }

    note for FixedRateProvider "Fixture sprint-1-fixed-v2, TRY per 1 unit: TRY 1, USD 50, EUR 56"
    note for ExchangeRateProvider "rate(from, to) = rate[from] / rate[to]"
    note for DashboardService "ACTIVE only. YEARLY price / 12. No intermediate rounding. Round the final total to 2 decimals, half up. Division by 12 must not fail on non-terminating decimals."
    note for SubscriptionRepository "Uniqueness of (userId, normalized name) should be enforced atomically, not only by the existsByNormalizedName check"

    Subscription --> Currency
    Subscription --> BillingCycle
    Subscription --> SubscriptionStatus
    DashboardSummary --> Currency
    SubscriptionService ..> NewSubscription
    SubscriptionService ..> UpdateSubscription
    SubscriptionService --> SubscriptionRepository
    SubscriptionService --> NameNormalizer
    DashboardService --> SubscriptionRepository
    DashboardService --> ExchangeRateProvider
    ExchangeRateProvider <|.. FixedRateProvider
    AuthFilter --> AuthStub
```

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

    U->>W: Fill form (name, price, currency, cycle, renewal date)
    W->>A: POST /subscriptions (Bearer, Accept-Language)
    alt unsupported Accept-Language
        A-->>W: 400 Problem (default English message)
    else token missing or unknown
        A-->>W: 401 Problem (localized)
    else body invalid (price, currency, blank name)
        A-->>W: 400 Problem (localized)
    else valid
        A->>S: create(userId, request)
        S->>N: normalize(name)
        N-->>S: trimmed, case-folded name
        S->>R: existsByNormalizedName(userId, normalized)
        alt name already used by this user
            R-->>S: true
            S-->>A: DuplicateSubscription
            A-->>W: 409 Problem
        else name is free
            R-->>S: false
            S->>R: save(subscription, status ACTIVE)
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
    participant X as Exchange Rate Provider

    U->>W: Open dashboard / choose base currency
    W->>A: GET /dashboard/summary?baseCurrency=USD (Bearer, Accept-Language)
    Note over A,D: baseCurrency is optional, defaults to TRY
    alt unsupported Accept-Language
        A-->>W: 400 Problem (default English message)
    else token missing or unknown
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
            D->>D: add converted amount (no intermediate rounding)
        end
        D->>D: round total to 2 decimals, half up
        Note over D: no ACTIVE subscriptions gives total 0 and count 0
        D-->>A: DashboardSummary
        A-->>W: 200 {totalMonthlyExpense, baseCurrency, activeSubscriptionsCount}
    end
    W-->>U: Total and active count (TR/EN number format) or localized error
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
    else token missing or unknown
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

## 6. Open points

1. **[TBD]** Hosting target and persistent database (Sprint 3 or later). Frontend and backend stack are decided (Section 2).
2. **Decided, out of scope for Sprint 2:** ETag / `If-Match` / 412 optimistic locking. It is not in the OpenAPI contract and 412 is not in the `Problem.status` enum. If adopted later, bump the contract (e.g. v0.5.0), add `ETag` to GET responses and a 412 branch in 5.3.
3. **Decided:** check order is Accept-Language (400, English), then token (401, localized). QA test cases follow this order.
4. **Known limitation:** the contract accepts only the exact values `tr-TR` and `en-US` (400 otherwise), while browsers send values like `tr-TR,tr;q=0.9`. The frontend sets the header explicitly.
5. **Decided:** `renewalDate` stays `date-time`; the UI sends `T00:00:00Z` and shows the UTC day.
6. **[TBD]** Cross-origin handling outside local development (Docker: reverse proxy or API serving the UI), owner Mona.
7. **Proposed contract changes, tracked in a separate issue, not in Sprint 2:** 500 `INTERNAL_ERROR` response, `price` maximum and two decimal places.
8. Backlog mapping: all diagrams in this document (C4 levels 1 to 3, class diagram, sequence diagrams 5.1 to 5.3) are delivered under issue #32 "[Arch] Create C4 Models & UML Diagrams". Mapping of individual sequence diagrams to implementation issues is added when those issues exist.
