# Sprint 3 scope addition: features 1–8

Owner of the implementation: Furkan Uğurlu (Implementation & Integration Engineer).
Contract: `api/openapi.yaml` **v0.5.0** (additive to v0.4.0). Base: the MVP in PR #61 (`docs/sprint-3/mvp-integration.md`).

The team decided during Sprint 3 to add the eight core features of the project overview to the first release. The Sprint 1
proposal had deferred two of them (spending forecasts and renewal alerts). This page records the change so that the
requirements, the contract, the architecture and the code stay consistent:

- **Section 2: draft user stories for the SRS.** Berrin (Product Owner) reviews them and adds them to the SRS and the backlog.
- **Sections 3 and 4: contract and architecture changes.** Ece (Lead Architect) reviews them and adds them to `architecture.md`.

Backlog (issues opened by the Scrum Master): #62 SRS update, #63 contract update, #64 database schema, #65 persistent
database, #66 categories, #67 free trial, #68 calendar and in-app reminders, #69 e-mail/push reminders, #75 forecast,
#79 budget, #80 one-click adding; simulator #76 and savings assistant #77. This change covers #66, #67, #68, #75, #76,
#77, #79, #80 and the contract part of #63. Not covered here: #64 and #65 (database), #69 (e-mail/push).

## 1. What was added

| # | Feature (project overview) | What the release does | Not included |
|---|---|---|---|
| 1 | Dashboard and spending analysis | Monthly and yearly total, active/paused/cancelled counts, spending by category (donut chart) | — |
| 2 | Advanced subscription management | Category per subscription; free-trial end date with "n days left" in the list | — |
| 3 | Payment calendar and reminders | Month calendar of planned payments; in-app list of payments and trial ends in the next 7 days (covers 1, 3 and 7 days ahead) | E-mail and browser notifications 1/3/7 days before: done in #69, see `reminders.md` |
| 4 | Savings assistant | Rule-based suggestions: trial ending, budget exceeded, price increase, several subscriptions in one category, one subscription above 40% of the total | Usage tracking ("not used for 30 days"): the app has no usage data |
| 5 | 12-month forecast | Planned payments per calendar month for 12 months (bar chart); yearly plans in their renewal month | — |
| 6 | Scenario simulator | Switch subscriptions off and see the monthly/yearly saving; nothing is stored | — |
| 7 | Budget alarm and limit | One monthly budget per user in any currency; warning from 80%, alarm above 100% | — |
| 8 | One-click adding | Search 28 popular services; name, category, currency and cycle are filled in, the user enters price and date | Brand logos and prices (logos are trademarks, prices change); the badge shows the initials |

Still out of scope, as in the Sprint 1 proposal: banking APIs, payment processing, cancellation automation,
live exchange rates, an external identity provider (local accounts were added later in Sprint 3: `authentication.md`). Notification delivery was added later in Sprint 3 by the Scrum Master's
issue #69 (e-mail and browser reminders, `reminders.md`). The optional features of the overview are not part of this change.

## 2. Draft user stories for the SRS (for Berrin)

| ID | User story | Acceptance criteria |
|---|---|---|
| US-07 (#66) | As a user, I want to give each subscription a category, so that I can see where my money goes. | Categories VIDEO, MUSIC, GAMING, SOFTWARE, CLOUD, NEWS, EDUCATION, FITNESS, OTHER; OTHER when none is chosen; the dashboard shows the monthly total per category (ACTIVE only) as a chart with amounts and percentages. |
| US-08 (#67) | As a user, I want to record a free trial, so that I do not pay for something I forgot to cancel. | Optional trial end date; the list shows "n days left"; payments before the trial end are not planned; the trial can be removed. |
| US-09 (#68) | As a user, I want a payment calendar and reminders, so that I know what is charged and when. | A month view with the planned payments of each day; the dashboard lists payments and trial ends of the next 7 days with "today / tomorrow / in n days". |
| US-10 (#75) | As a user, I want a 12-month spending forecast, so that I can plan ahead. | Totals for each of the next 12 calendar months, starting with the current one; each subscription is counted from its next payment date (`renewalDate`), so a monthly plan whose next payment is next month is counted 11 times; YEARLY prices appear in full in their renewal month; a payment on the 31st falls on the last day of shorter months. The UI names the period (e.g. December 2026 – November 2027). |
| US-11 (#79) | As a user, I want to set a monthly budget, so that I am warned before I overspend. | Amount > 0 in TRY, USD or EUR; compared with the monthly total in the base currency; WARNING from 80%, EXCEEDED above 100%; can be changed and removed. |
| US-12 (#76) | As a user, I want to simulate cancelling subscriptions, so that I can see the saving before I decide. | Choosing subscriptions shows the current and simulated monthly and yearly totals and the saving; no data changes. |
| US-13 (#77) | As a user, I want savings suggestions, so that I can reduce my spending. | Suggestions for: trial ending within 7 days, budget exceeded, last price change was an increase, two or more subscriptions in one category (not OTHER), one subscription above 40% of the monthly total; each shows a yearly amount in the base currency; TR and EN. |
| US-14 (#80) | As a user, I want to pick popular services, so that adding is quick. | Every service has a name, display colour, category, currency and billing cycle (SRS v0.6); search by name; picking fills name, category, currency and billing cycle; the user enters price and date; nothing is saved until the user saves the form; no logos. |

Suggested functional requirements: FR-13 Category (US-07), FR-14 Free trial (US-08), FR-15 Payment schedule and calendar
(US-09, US-10), FR-16 Budget (US-11), FR-17 Simulation (US-12), FR-18 Savings insights (US-13), FR-19 Service catalog (US-14).
Business rules: BR-09 forecast schedule (section 5), BR-10 budget thresholds 80% / 100%, BR-11 insight thresholds 7 days / 40%.

## 3. Contract changes, v0.4.0 → v0.5.0 (for Ece)

All changes are additive. A v0.4.0 client keeps working; new request fields are optional.

| Change | Operation / schema |
|---|---|
| `category` (default OTHER) and `trialEndsAt` (date-time; `null` removes it) on subscriptions | `NewSubscription`, `UpdateSubscription`, `Subscription` (`category` always in responses) |
| `totalYearlyExpense`, `byCategory`, `budget` in the summary | `getDashboardSummary`, `DashboardSummary`, `CategoryTotal`, `BudgetStatus` |
| Payments per calendar month, 1–24 months | `GET /dashboard/forecast` → `getForecast`, `Forecast`, `ForecastMonth`, `Payment` |
| What-if totals without chosen subscriptions | `POST /dashboard/simulation` → `simulateDashboard`, `SimulationRequest`, `Simulation` |
| Savings suggestions | `GET /dashboard/insights` → `listInsights`, `Insight` |
| Monthly budget | `GET/PUT/DELETE /budget` → `getBudget`, `setBudget`, `deleteBudget`, `Budget`; 404 `BUDGET_NOT_FOUND` |

`tests/test_contract.py`: the agreed-scope test now lists the 12 operations, and new acceptance cases cover category,
trial, budget and simulation payloads. The backend test `contract-responses.test.ts` produces every documented status of
all 12 operations and validates every body against the schemas.

## 4. Architecture additions (for Ece's `architecture.md`)

New components in the REST API container (C4 level 3). They follow the existing pattern Controller → Service →
Repository / Exchange Rate Provider:

| Component | Responsibility | File in `src/backend/src/` |
|---|---|---|
| Budget Controller | GET/PUT/DELETE /budget | `http/budget-controller.ts` |
| Budget Service | one budget per user, 404 when none | `services/budget-service.ts` |
| Budget Repository (interface + in-memory) | stores the budget per user | `repository/budget-repository.ts` |
| Dashboard Service (extended) | summary with categories and budget status, forecast, simulation | `services/dashboard-service.ts` |
| Insight Service | rule-based suggestions | `services/insight-service.ts` |
| Payment schedule (domain) | payment days of a subscription in a month | `domain/schedule.ts` |
| Exact money (domain) | exact fractions, one final half-up rounding | `domain/money.ts` |
| Subscription Repository (extended) | keeps the last price change per subscription | `repository/subscription-repository.ts` |

```mermaid
flowchart TB
    DashC["Dashboard Controller<br/>summary, forecast, simulation, insights"] --> DashS["Dashboard Service"]
    DashC --> InsS["Insight Service"]
    BudC["Budget Controller"] --> BudS["Budget Service"]
    DashS --> Repo["Subscription Repository"]
    DashS --> BudR["Budget Repository"]
    DashS --> Rates["Exchange Rate Provider"]
    InsS --> Repo
    InsS --> BudR
    InsS --> Rates
    BudS --> BudR
```

Class diagram additions: `Subscription` gets `category: Category` and `trialEndsAt?: Instant`; new value types `Budget`,
`BudgetStatus`, `Forecast`, `Payment`, `Simulation`, `Insight`; `SubscriptionRepository` gets
`recordPriceChange / clearPriceChange / findPriceChanges`; new `BudgetRepository { find, save, delete }`.

The web frontend gets two views (Calendar, Simulator) and new dashboard components; it still calls only the REST API.

## 5. Rules in the code

| Rule | Detail | Test |
|---|---|---|
| Payment schedule | Pays on `renewalDate` and every month (MONTHLY) or 12 months (YEARLY) after it, never before; day 31 → last day of shorter months, 29 Feb in leap years; payments before `trialEndsAt` are free | `src/backend/tests/features.test.ts` |
| Forecast | Starts with the current UTC month; only ACTIVE; payment amounts rounded one by one; month totals and the overall total are exact sums rounded once | same |
| Yearly total | Exact monthly equivalent × 12, rounded once | `tests/dashboard-service.test.ts` |
| Budget | Limit converted to the base currency; usedPercent with one decimal; WARNING ≥ 80%, EXCEEDED > 100% | `tests/features.test.ts` |
| Insights | Trial within 7 days; price increase in the same currency (a currency change resets it); same category with 2+ (not OTHER): saving = all but the cheapest; high share > 40% with 2+ active; sorted by yearly amount | same |
| Simulation | Unknown or foreign id → 404; paused/cancelled ids change nothing; duplicates ignored | same |

## 6. Evidence

| Suite | Result |
|---|---|
| Backend (`npm run test:coverage`) | 96 tests, 100% lines |
| Contract CI (`validate_contract.py`, `python -m unittest`) | 12 operations, 24 schemas, 44 examples; 34 tests |
| Frontend (`npm test`) | 67 tests, including 10 feature tests and the TR/EN check on every new screen and dialog |
| End-to-end in Chrome (`src/frontend/e2e/smoke_test.py`) | 51/51, including all 8 features |
| Prototype check | 180/180 (unchanged behaviour) |
