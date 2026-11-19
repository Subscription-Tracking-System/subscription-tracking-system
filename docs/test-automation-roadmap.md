# Test Automation Roadmap

Owner: Baran Nayman (QA Engineer)
Source: UML Sequence Diagrams 5.1 to 5.3 (`architecture.md`, branch `docs/sprint-2-architecture`), `api/openapi.yaml` v0.4.0

## 1. Purpose and Scope

This document turns the sequence diagrams 5.1 to 5.3 into a test automation roadmap. It lists what each diagram requires us to test and prepares the test cases for future sprints.

In scope: REST API behavior (status codes, validation, business rules, localized errors).
Out of scope for now: payments, live banking data, real identity provider, live FX API, notifications.

## 2. Diagram Analysis

### Common check order (all diagrams)

1. Accept-Language is checked first: unsupported value returns 400 with the default English message.
2. Token is checked second: missing or unknown token returns 401 (localized).
3. Request body or parameters are validated third.

QA test cases follow this order (architecture.md, Open points, item 3).

### 5.1 Create subscription (POST /subscriptions)

- Actors: User, Web Frontend, REST API, Subscription Service, Name Normalizer, Repository
- Main flow: valid request returns 201 with the subscription (status ACTIVE) and a Location header
- Alternative and error flows:
  - 400 unsupported Accept-Language
  - 401 token missing or unknown
  - 400 invalid body (price, currency, blank name)
  - 409 name already used by this user (names are trimmed and case-folded before comparison)

### 5.2 Dashboard summary (GET /dashboard/summary)

- Actors: User, Web Frontend, REST API, Dashboard Service, Repository, Exchange Rate Provider
- Main flow: 200 with totalMonthlyExpense, baseCurrency, activeSubscriptionsCount
- Alternative and error flows:
  - 400 unsupported Accept-Language
  - 401 token missing or unknown
  - 400 unsupported baseCurrency
- Business rules to verify:
  - baseCurrency is optional and defaults to TRY
  - only ACTIVE subscriptions are counted
  - YEARLY price is divided by 12

## 3. Test Cases

Priority: P1 = must automate first, P2 = next, P3 = later.

### 3.1 Create subscription (5.1)

| ID | Scenario | Expected result | Priority |
|---|---|---|---|
| TC-5.1-01 | Valid request with valid token and language | 201, subscription status ACTIVE, Location header present | P1 |
| TC-5.1-02 | Unsupported Accept-Language | 400, default English message | P1 |
| TC-5.1-03 | Token missing | 401, localized message (tr-TR and en-US) | P1 |
| TC-5.1-04 | Token unknown | 401, localized message | P1 |
| TC-5.1-05 | Invalid price | 400, localized message | P1 |
| TC-5.1-06 | Unsupported currency | 400, localized message | P1 |
| TC-5.1-07 | Blank name | 400, localized message | P1 |
| TC-5.1-08 | Name already used by the same user | 409 | P1 |
| TC-5.1-09 | Same name with different case or extra spaces ("Netflix" and " netflix ") | 409 | P2 |
| TC-5.1-10 | Same name used by a different user | 201 | P2 |
| TC-5.1-11 | Check order: unsupported language and bad token together | 400 in English (language is checked first) | P2 |
| TC-5.1-12 | Check order: valid language and bad token | 401 localized | P2 |

### 3.2 Dashboard summary (5.2)

| ID | Scenario | Expected result | Priority |
|---|---|---|---|
| TC-5.2-01 | Valid request without baseCurrency | 200, baseCurrency TRY | P1 |
| TC-5.2-02 | Valid request with baseCurrency=USD | 200, baseCurrency USD | P1 |
| TC-5.2-03 | Unsupported baseCurrency | 400, localized message | P1 |
| TC-5.2-04 | Unsupported Accept-Language | 400, default English message | P1 |
| TC-5.2-05 | Token missing or unknown | 401, localized message | P1 |
| TC-5.2-06 | User has no ACTIVE subscriptions | 200, total 0 and count 0 | P1 |
| TC-5.2-07 | PAUSED and CANCELLED subscriptions exist | Not included in total or count | P1 |
| TC-5.2-08 | YEARLY subscription | Price divided by 12 | P1 |
| TC-5.2-09 | Currency conversion with fixed rates (TRY 1, USD 50, EUR 56) | Total matches manual calculation | P1 |
| TC-5.2-10 | Rounding | No intermediate rounding, final total rounded to 2 decimals, half up | P2 |
| TC-5.2-11 | Two users with different subscriptions | Each user sees only their own total | P2 |

### 3.3 Update or delete subscription (5.3)

| ID | Scenario | Expected result | Priority |
|---|---|---|---|
| TC-5.3-01 | PATCH with valid body | 200, updated subscription | P1 |
| TC-5.3-02 | DELETE existing subscription | 204, no body | P1 |
| TC-5.3-03 | Unsupported Accept-Language | 400, default English message | P1 |
| TC-5.3-04 | Token missing or unknown | 401, localized message | P1 |
| TC-5.3-05 | PATCH with empty body | 400, localized message | P1 |
| TC-5.3-06 | PATCH with bad price, currency, blank name or status | 400, localized message | P1 |
| TC-5.3-07 | PATCH or DELETE with an id that does not exist | 404 | P1 |
| TC-5.3-08 | PATCH or DELETE with another user's subscription id | 404 | P1 |
| TC-5.3-09 | PATCH name to one already used by the same user | 409 | P1 |
| TC-5.3-10 | PATCH with the subscription's own current name | 200, no conflict | P2 |
| TC-5.3-11 | GET the subscription after DELETE | 404 | P2 | 

## 4. Tools (proposed, to be confirmed with the team)

| Area | Proposed tool | Reason |
|---|---|---|
| API tests | Jest + Supertest | Backend is Node.js + Express + TypeScript (architecture.md, Section 2) |
| Contract tests | pytest + jsonschema | Already used in the repository (`tests/test_contract.py`, `scripts/validate_contract.py`) |
| UI tests (TR/EN, forms, dashboard) | Playwright | Frontend is React + Vite + TypeScript |
| CI | GitHub Actions | Contract CI already exists, test jobs can be added next to it |

## 5. Sprint Plan (proposed)

| Sprint | Goal | Test cases |
|---|---|---|
| Sprint 2 | Test setup and the happy paths and error codes that block other work | All P1 cases: TC-5.1-01 to 08, TC-5.2-01 to 09, TC-5.3-01 to 09 |
| Sprint 3 | Edge cases and check order, run the tests in CI | All P2 cases: TC-5.1-09 to 12, TC-5.2-10 and 11, TC-5.3-10 and 11 |
| Later | UI tests with Playwright, TR and EN language switch, regression suite | New cases to be written when the UI exists |

Exit criteria for each sprint: all planned cases are automated, they run in CI, and failed cases have a GitHub issue.

## 6. Risks and Open Points

- The persistent database is still TBD (architecture.md, Open points, item 1). Tests use the in-memory repository for now and may need changes later.
- Accept-Language accepts only `tr-TR` and `en-US`. Browser values like `tr-TR,tr;q=0.9` return 400, so tests must send the exact values.
- Check order (language, then token, then body) is a team decision, not part of the OpenAPI contract. If it changes, TC-5.1-11 and TC-5.1-12 must be updated.
- Planned contract changes (500 INTERNAL_ERROR, price maximum and two decimal places) are not in Sprint 2. New cases will be added if they are adopted.
- The implementation does not exist yet, so the tool choices above may change once the code is in the repository.