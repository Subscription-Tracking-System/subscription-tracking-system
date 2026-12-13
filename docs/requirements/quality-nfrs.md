# Quality Non-Functional Requirements (NFRs)

Owner: Baran Nayman (QA Engineer)
Input for: SRS
Status: Draft. Values marked "proposed" need team confirmation.

## 1. Security

| ID | Requirement | How to verify |
|---|---|---|
| NFR-SEC-01 | Every endpoint except the documented public ones must require a valid Bearer token. A missing or unknown token returns 401 with a localized message. | API tests (TC-5.1-03, TC-5.1-04, TC-5.2-05, TC-5.3-04) |
| NFR-SEC-02 | A user can only read, change or delete their own subscriptions. Another user's id returns 404. | API tests (TC-5.3-08, TC-5.2-11) |
| NFR-SEC-03 | Error responses must not expose stack traces, internal class names or file paths. | API tests on 4xx and 5xx responses |
| NFR-SEC-04 | The Local Auth Stub is for development only. Real authentication must replace it before any public deployment. | Review before release |
| NFR-SEC-05 | Production traffic must use HTTPS. Plain HTTP is allowed only for local development (`http://localhost:8000`). | Deployment review (when a hosting target is chosen) |

## 2. Usability and Localization

| ID | Requirement | How to verify |
|---|---|---|
| NFR-USA-01 | The user interface and all API error messages are available in Turkish (tr-TR) and English (en-US). | UI tests and API tests in both languages |
| NFR-USA-02 | The user can switch the language without losing the data entered in a form. | UI test (language switch scenario) |
| NFR-USA-03 | Numbers and currency amounts are shown in the format of the selected language. | UI test on the dashboard |
| NFR-USA-04 | A validation error must say which field is wrong and how to fix it. | API and UI tests on 400 responses |
| NFR-USA-05 | Adding a subscription must take at most one form submission with five fields (name, price, currency, cycle, renewal date). | Manual walkthrough, UI test |

## 3. Maintainability

| ID | Requirement | How to verify |
|---|---|---|
| NFR-MNT-01 | `api/openapi.yaml` is the single source of truth for the API. Code and tests must match it. | Contract CI (already exists) |
| NFR-MNT-02 | Every change goes through a Pull Request with at least one peer review and passing CI checks. | GitHub PR history |
| NFR-MNT-03 | Automated test coverage of the business logic must be at least 70% (proposed). | Coverage report in CI |
| NFR-MNT-04 | The data store sits behind a repository interface so a database can replace the in-memory store without changing the services. | Code review, unit tests with a fake repository |
| NFR-MNT-05 | The exchange rate source sits behind an interface so the fixed-rate stub can be replaced by a live service later. | Code review |

## 4. Performance

| ID | Requirement | How to verify |
|---|---|---|
| NFR-PRF-01 | 95% of API requests must respond within 500 ms with up to 1,000 subscriptions per user (proposed). | Load test (later sprint) |
| NFR-PRF-02 | The dashboard summary must respond within 1 second for a user with 1,000 subscriptions (proposed). | Load test (later sprint) |

## 5. Reliability and Correctness

| ID | Requirement | How to verify |
|---|---|---|
| NFR-REL-01 | The monthly total uses the fixed rates (TRY 1, USD 50, EUR 56), no intermediate rounding, and rounds the final result to 2 decimals, half up. | API tests (TC-5.2-09, TC-5.2-10) |
| NFR-REL-02 | Division by 12 for yearly prices must never fail on non-terminating decimals. | API test (TC-5.2-08) |
| NFR-REL-03 | A subscription name must be unique per user (trimmed, case-folded), also when two requests arrive at the same time. | API tests (TC-5.1-08, TC-5.1-09), concurrency test |
| NFR-REL-04 | An unexpected server error must return a Problem response and must not crash the application. | API test (after the 500 INTERNAL_ERROR contract change is adopted) |

## 6. Compatibility

| ID | Requirement | How to verify |
|---|---|---|
| NFR-CMP-01 | The web frontend must work in the current versions of Chrome, Firefox and Edge (proposed). | UI tests with Playwright |
| NFR-CMP-02 | The frontend must send the exact Accept-Language values `tr-TR` or `en-US`. | UI test, API test |