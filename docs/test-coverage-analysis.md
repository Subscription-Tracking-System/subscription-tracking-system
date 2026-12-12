
# Sprint 1 – Test Coverage Analysis

## 1. Purpose

The purpose of this document is to analyze the test coverage of the Subscription Tracking System project during Sprint 1.

The analysis focuses only on contract-level validation of the OpenAPI document, schemas, and documented examples. The existing automated tests do not send HTTP requests to a running API. Actual API endpoint behavior has not yet been tested because the backend has not been implemented. Frontend and UI testing are also outside this analysis.

## 2. Current Test Environment

- API contract: `api/openapi.yaml`
- Contract validation script: `scripts/validate_contract.py`
- Automated tests: `tests/test_contract.py`
- CI workflow: `.github/workflows/contract.yml`
- Python version: 3.12
- Existing automated tests: 28
- Latest local test result: 28 passed

## 3. Test Coverage Analysis

All coverage statuses below refer only to contract-level validation, not implemented feature behavior or runtime API endpoint coverage. No actual endpoint behavior has been tested, including CRUD operations, authentication, persistence, or dashboard calculations.

| Requirement / Feature | Existing Test Coverage | Status | Notes |
|---|---|---|---|
| Subscription creation | Required fields, invalid values and extra fields tested | Covered | |
| Subscription listing | No specific test | Not covered | |
| Subscription details | No specific test | Not covered | |
| Subscription update | Valid and invalid PATCH payloads tested | Covered | |
| Subscription deletion | No specific test | Not covered | |
| Supported currencies | TRY, USD, EUR and unsupported currency tested | Covered | |
| Billing cycles | MONTHLY and YEARLY accepted; WEEKLY rejected as an unsupported negative test input. | Covered | |
| Subscription statuses | ACTIVE, PAUSED, CANCELLED and invalid status tested | Covered | |
| Dashboard summary | Valid and invalid dashboard payloads tested | Covered | |
| Authentication rules | No specific test | Not covered | |
| Error responses | Documented error examples and status consistency tested | Partially covered | |
| Date and time validation | Valid offset and invalid timestamps tested | Covered | |
## 4. Specification Review Status

### Resolved in the submission document

The following items are removed from the open issue list based on the QA owner's supplied submission-document references. Resolution in documentation does not establish runtime implementation or successful API testing.

| Area | Status | Submission Reference | Current API Contract Comparison |
|---|---|---|---|
| Exchange Rates | Resolved in the submission document | Submission Document Section 2.4 | OpenAPI describes fixed mock rates and illustrates USD/TRY = 35, but does not contain the complete rate table. The integration handoff and fixture document TRY = 1, USD = 35, EUR = 40 (TRY per unit). This is a documentation completeness difference; the available values do not conflict. |
| Duplicate Subscription Names | Resolved in the submission document | Submission Document Section 3 | OpenAPI defines per-user name uniqueness and HTTP 409 with `DUPLICATE_SUBSCRIPTION`, but does not specify case or whitespace normalization. Any normalization rule in the submission document is not explicitly represented in the API contract. |

The current submission document containing Section 2.4 was not available in the repository for this review. These resolution references are supplied by the QA owner; exact rate/normalization details and error-code agreement with that revision have not been independently verified. The previously reviewed Team 5 PDF contains no Section 2.4 and does not enumerate all error codes. No API contract changes are made by this analysis.

### Items requiring clarification

The following points remain open:

| Area | Potential Gap | Recommendation |
|---|---|---|
| Renewal Dates | The acceptance of past renewal dates is not specified. | Clarify whether past dates are allowed. |
| HTTP 500 Responses | Unexpected server errors are not documented; the current `Problem.status` enum permits only 400, 401, 404, and 409. | Clarify the expected HTTP 500 response and error code, and coordinate any required contract update with the contract owner. |

## 5. Recommendations

Based on the current test coverage analysis, the following improvements are recommended:

| Area | Recommendation | Priority |
|---|---|---|
| Subscription Listing | Add contract tests for subscription listing responses. | Medium |
| Subscription Details | Add contract tests to verify subscription detail responses. | Medium |
| Subscription Deletion | Add contract tests for successful deletion and expected error responses. | Medium |
| Authentication | Define and test expected responses for missing or invalid authentication tokens. | High |
| Error Handling | Expand error response examples and validation scenarios. | High |
| Renewal Dates | Clarify whether past renewal dates are accepted. | Medium |
| HTTP 500 Responses | Clarify the response structure and error code for unexpected server errors. | Medium |

Since Sprint 1 focuses on project foundation and API contract definition, these recommendations should be considered for future development and testing activities.
## 6. Planned API Test Scenarios

**Status of all six scenarios: Planned – Not Executed.** These are future runtime API tests, separate from the existing 28 automated contract tests. No backend is implemented, no HTTP requests have been executed for these scenarios, and no runtime Pass/Fail results are claimed.

Execution prerequisites: a running backend, a documented local authentication stub with a valid test-user token, isolated test data, and the agreed fixed mock-rate configuration. Except for API-05, use valid Bearer authentication and `Accept-Language: en-US`. Reset data between scenarios to avoid unintended duplicate-name or dashboard-total changes.

| Test ID | Scenario / Request | Preconditions and Test Data | Expected Runtime Result | Status |
|---|---|---|---|---|
| API-01 | Successful `POST /subscriptions` | No subscription named Netflix exists for the test user. Send `name: Netflix`, `price: 15.99`, `currency: USD`, `billingCycle: MONTHLY`, and a valid offset-aware `renewalDate` accepted under the clarified date policy. | HTTP 201; a `Subscription` response with a nonempty `id`, matching input fields, and `status: ACTIVE`; `Location` identifies the created resource. No error code. | Planned – Not Executed |
| API-02 | Invalid `POST /subscriptions` | Use the otherwise valid API-01 payload with `price: -0.01`. | HTTP 400; `application/problem+json`, `status: 400`, `code: INVALID_INPUT`. | Planned – Not Executed |
| API-03 | Missing resource: `GET /subscriptions/{id}` | Use a nonempty, syntactically valid ID confirmed absent from the isolated test dataset. | HTTP 404; `application/problem+json`, `status: 404`, `code: SUBSCRIPTION_NOT_FOUND`. | Planned – Not Executed |
| API-04 | Duplicate `POST /subscriptions` | The test user already owns a subscription named Netflix. Submit an otherwise valid create payload with exactly the same name. This scenario does not depend on unverified case/whitespace normalization details. | HTTP 409; `application/problem+json`, `status: 409`, `code: DUPLICATE_SUBSCRIPTION`. | Planned – Not Executed |
| API-05 | Missing Bearer token: `GET /subscriptions` | Omit the `Authorization` header; keep the rest of the request valid. | HTTP 401; `application/problem+json`, `status: 401`, `code: UNAUTHORIZED`; Bearer challenge in `WWW-Authenticate`. | Planned – Not Executed |
| API-06 | Monthly total: `GET /dashboard/summary?baseCurrency=TRY` | The user's only ACTIVE records are USD 15.99 MONTHLY and TRY 1200 YEARLY. Use fixed USD/TRY = 35. Any PAUSED/CANCELLED fixture records are excluded. | HTTP 200; `totalMonthlyExpense: 659.65`, `baseCurrency: TRY`, `activeSubscriptionsCount: 2`. Calculation: `(15.99 × 35) + (1200 / 12) = 659.65`. No error code. | Planned – Not Executed |

### Expected error-code comparison

| Scenario | Current OpenAPI Evidence | Submission Document Comparison |
|---|---|---|
| API-02 | `BadRequest` examples specify `INVALID_INPUT` for a negative price. `INVALID_CURRENCY` belongs to unsupported-currency input and is not the expected code for this scenario. | The previously reviewed PDF documents HTTP 400 for invalid input, but does not specify the negative-price code. Exact agreement with the current submission document remains unverified. |
| API-03 | `NotFound` specifies `SUBSCRIPTION_NOT_FOUND` for HTTP 404. | The previously reviewed PDF documents HTTP 404 for missing/foreign resources, but does not specify this code. Exact agreement with the current submission document remains unverified. |
| API-04 | `DuplicateName` specifies `DUPLICATE_SUBSCRIPTION` for HTTP 409. | Section 3 is recorded above as resolved per the QA owner's reference. The previously reviewed PDF agrees on per-user duplicates returning 409, but does not specify this code; agreement with the current revision remains unverified. |
| API-05 | `Unauthorized` specifies `UNAUTHORIZED` for HTTP 401. | The previously reviewed PDF documents HTTP 401 for missing/invalid authentication, but does not specify this code. Exact agreement with the current submission document remains unverified. |

All four expected codes also match `docs/sprint-1/integration-handoff.md`. They are concrete values from OpenAPI response examples; the generic `Problem.code` schema itself allows any nonempty string. This is planned runtime assertion coverage, not proof that the backend returns those codes. API-01 and API-06 are successful responses and have no expected error code.

## 7. Conclusion

During Sprint 1, the testing activities focused on analyzing the OpenAPI contract and reviewing the existing automated contract tests.

A total of 28 automated tests were executed successfully. These tests verify only contract-level rules, schema validation, documented examples, and documented response structures; they do not verify responses from a running API or actual business-rule execution.

The analysis also identified areas that require additional test coverage and clarification in the API specification.

Since the frontend and backend have not yet been implemented, UI testing and runtime API testing have not been performed.

The findings and recommendations in this document will help guide testing activities in future sprints.


**Note:** The existing automated tests focus on contract validation. They do not verify actual API endpoint behavior because the backend has not yet been implemented.
