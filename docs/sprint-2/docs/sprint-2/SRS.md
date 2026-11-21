
# Software Requirements Specification (SRS)
## Subscription Tracking System — Sprint 2

**Document Version:** 0.1  
**Status:** Draft  
**Team:** Team 5 — SENG 321  
**Project:** Subscription Tracking System

---

## 1. Introduction

### 1.1 Purpose

This document defines the software requirements of the Subscription Tracking System. It provides a shared reference for the Product Owner, developers, QA engineers, and other project stakeholders.

The document describes the system's functional requirements, business rules, interfaces, constraints, and quality requirements. Sprint 2 requirements will be refined and updated based on the approved Product Backlog.

### 1.2 Scope

The Subscription Tracking System is a web-based application that allows users to manage recurring subscriptions in different currencies and view their consolidated monthly expenses.

The system supports Turkish and English interfaces and provides a dashboard that converts subscription expenses into a selected base currency using mock exchange rates.

The first-release scope includes subscription management, currency handling, monthly expense calculation, dashboard functionality, and localization.

Real banking integrations, payment processing, automated cancellation, renewal notifications, spending forecasts, live exchange rates, and real identity-provider implementation are outside the initial scope.

### 1.3 Intended Audience

- Product Owner and Requirements Engineer
- Software Developers
- Software Architect
- QA and Test Automation Engineers
- Scrum Master
- Course instructors and teaching assistants

### 1.4 Definitions

| Term | Definition |
|---|---|
| Subscription | A recurring service or product expense managed by the user |
| Billing Cycle | Monthly or yearly payment period |
| Base Currency | Currency used to display the dashboard's consolidated total |
| Mock Exchange Rate | Fixed test exchange rate used for currency conversion |
| ACTIVE | Subscription currently included in monthly expense calculations |
| PAUSED | Subscription temporarily inactive |
| CANCELLED | Subscription no longer active |
| CRUD | Create, Read, Update, and Delete operations |
| i18n | Internationalization and localization support |

---

## 2. Overall Description

### 2.1 Product Perspective

The Subscription Tracking System is a web application supported by an API contract. It provides subscription management, currency conversion, localization, and dashboard functionality.

The system uses a documented local authentication stub and mock exchange-rate source for the initial release.

### 2.2 User Classes

**Individual User**

The primary user who enters, manages, and views personal subscriptions.

**Project Stakeholders**

Course instructors and teaching assistants who evaluate the system and the software engineering process.

### 2.3 Operating Environment

- Web browser
- Web-based user interface
- REST API
- Local development and testing environment
- Mock authentication and exchange-rate services

### 2.4 Assumptions and Dependencies

- Users manually enter their subscription information.
- Supported currencies are TRY, USD, and EUR.
- Supported interface languages are Turkish and English.
- Exchange rates are provided by a fixed mock source.
- Authentication is handled through a documented local stub during the initial release.
- The Sprint 2 Product Backlog defines additional sprint-specific requirements.

---

## 3. Functional Requirements

### FR-01: Interface Language Selection

The system shall allow users to switch the interface language between Turkish and English.

The selected language shall be stored in browser local storage.

The interface shall update without requiring a page reload.

API error messages shall be localized according to the supported language.

### FR-02: Subscription Creation

The system shall allow users to add a subscription by entering:

- Subscription name
- Price
- Currency
- Billing cycle
- Renewal date

Supported currencies shall be TRY, USD, and EUR.

Supported billing cycles shall be MONTHLY and YEARLY.

New subscriptions shall have ACTIVE status by default.

Invalid input shall result in an appropriate error response.

### FR-03: Subscription Listing and Viewing

The system shall allow users to list and view their subscriptions.

Users shall be able to retrieve subscriptions according to their status when supported by the API.

The system shall not expose subscriptions belonging to another user.

### FR-04: Subscription Updating

The system shall allow users to update existing subscription information, including applicable fields such as name, price, currency, billing cycle, renewal date, and status.

The dashboard total shall be recalculated after relevant updates.

### FR-05: Subscription Deletion

The system shall allow users to permanently delete a subscription.

Deleted subscriptions shall no longer be included in dashboard calculations.

### FR-06: Subscription Status Management

The system shall support the following subscription statuses:

- ACTIVE
- PAUSED
- CANCELLED

Only ACTIVE subscriptions shall contribute to the monthly expense calculation.

### FR-07: Monthly Expense Calculation

The system shall calculate the monthly equivalent of subscriptions.

- MONTHLY subscriptions shall contribute their original monthly price.
- YEARLY subscriptions shall contribute their yearly price divided by 12.
- Only ACTIVE subscriptions shall be included.

### FR-08: Dashboard Summary

The system shall provide a dashboard displaying:

- Total monthly subscription expense
- Selected base currency
- Number of active subscriptions

The dashboard shall update when subscriptions are added, modified, or deleted.

### FR-09: Base Currency Selection

The system shall allow users to select TRY, USD, or EUR as the dashboard base currency.

The default base currency shall be TRY.

The selected base currency shall be independent of the interface language.

### FR-10: Currency Conversion

The system shall convert subscription amounts using the configured mock exchange rates.

The conversion shall follow the project's defined exchange-rate calculation rules.

The system shall not use live exchange-rate APIs in the initial release.

### FR-11: Localization

The system shall support the following locales:

- tr-TR
- en-US

The default locale shall be en-US when no supported language is specified.

The system shall localize error titles and details while maintaining stable machine-readable error codes.

### FR-12: Authentication and Resource Ownership

API requests shall require a Bearer token.

The authenticated user's identity shall be determined by the authentication mechanism, not by user information supplied in the request body.

Users shall only access their own subscriptions.

Requests for missing or other users' resources shall return 404 responses.

---

## 4. Business Rules

### BR-01: Supported Currencies

The system shall support TRY, USD, and EUR.

### BR-02: Base Currency

The dashboard base currency shall be TRY, USD, or EUR.

The default shall be TRY.

### BR-03: Monthly Equivalent

MONTHLY subscriptions shall be counted once.

YEARLY subscriptions shall be divided by 12.

### BR-04: Active Subscriptions

Only ACTIVE subscriptions shall be included in the monthly expense total.

### BR-05: Duplicate Subscription Names

A user shall not have two subscriptions with the same name.

Names shall be compared after trimming leading and trailing whitespace and ignoring case.

Duplicate subscription names shall result in a 409 Conflict response.

Different users may use the same subscription name.

### BR-06: Resource Access

A user shall not access another user's subscription.

Such requests shall return 404 Not Found.

### BR-07: Deletion

DELETE shall permanently remove a subscription.

To retain a subscription record while excluding it from calculations, its status may be changed to CANCELLED.

### BR-08: Currency Conversion

Currency conversion shall use the project's configured mock exchange rates.

The calculation shall not use live market rates.

The exchange-rate fixture and values shall be verified against the current repository implementation before final approval.

---

## 5. External Interface Requirements

### 5.1 User Interface

The user interface shall provide:

- Subscription management forms
- Subscription list and detail views
- Dashboard summary
- Currency selection
- Language selection
- Localized messages

### 5.2 API Interface

The API shall provide operations for:

- Listing subscriptions
- Creating subscriptions
- Retrieving a subscription
- Updating a subscription
- Deleting a subscription
- Retrieving the dashboard summary

### 5.3 Authentication Interface

API requests shall use Bearer-token authentication through the documented local authentication stub.

### 5.4 Localization Interface

The API shall support the Accept-Language header for supported locales.

---

## 6. Non-Functional Requirements

### 6.1 Usability

The system shall allow users to enter multiple subscriptions and view their consolidated monthly expense through the dashboard.

### 6.2 Localization

The interface shall support Turkish and English.

Currency and numeric values shall be formatted according to the selected locale and currency.

### 6.3 Compatibility

The user interface shall support standard web browser environments.

### 6.4 Maintainability

Currency conversion logic shall be separated from the interface so that the mock exchange-rate source can be replaced in the future.

### 6.5 Quality Requirements

## 6. Quality Non-Functional Requirements

The following quality non-functional requirements were provided by the QA Engineer and shall be incorporated into the Sprint 2 SRS.

### 6.1 Security

| ID | Requirement | Verification |
|---|---|---|
| NFR-SEC-01 | Every endpoint except documented public endpoints shall require a valid Bearer token. Missing or unknown tokens shall return HTTP 401 with a localized message. | API tests (TC-5.1-03, TC-5.1-04, TC-5.2-05, TC-5.3-04) |
| NFR-SEC-02 | A user shall only be able to read, modify, or delete their own subscriptions. Access to another user's subscription shall return HTTP 404. | API tests (TC-5.3-08, TC-5.2-11) |
| NFR-SEC-03 | Error responses shall not expose stack traces, internal class names, or file paths. | API tests on 4xx and 5xx responses |
| NFR-SEC-04 | The Local Auth Stub shall be used for development only. Real authentication shall replace it before public deployment. | Review before release |
| NFR-SEC-05 | Production traffic shall use HTTPS. Plain HTTP shall only be permitted for local development (`http://localhost:8000`). | Deployment review |

### 6.2 Usability and Localization

| ID | Requirement | Verification |
|---|---|---|
| NFR-USA-01 | The user interface and all API error messages shall be available in Turkish (tr-TR) and English (en-US). | UI and API tests in both languages |
| NFR-USA-02 | Users shall be able to switch languages without losing data entered into a form. | UI test: language-switch scenario |
| NFR-USA-03 | Numbers and currency amounts shall be displayed according to the selected language's formatting conventions. | UI test on the dashboard |
| NFR-USA-04 | Validation errors shall identify the incorrect field and explain how to fix the error. | API and UI tests for HTTP 400 responses |
| NFR-USA-05 | Adding a subscription shall require no more than one form submission containing five fields: name, price, currency, cycle, and renewal date. | Manual walkthrough and UI test |

### 6.3 Maintainability

| ID | Requirement | Verification |
|---|---|---|
| NFR-MNT-01 | `api/openapi.yaml` shall be the single source of truth for the API. Code and tests shall conform to it. | Contract CI |
| NFR-MNT-02 | Every change shall go through a Pull Request with at least one peer review and passing CI checks. | GitHub PR history |
| NFR-MNT-03 | Automated test coverage of business logic shall be at least 70%. | Coverage report in CI |
| NFR-MNT-04 | The data store shall be accessed through a repository interface so that a database can replace the in-memory store without changing services. | Code review and unit tests with a fake repository |
| NFR-MNT-05 | The exchange rate source shall use an interface so that the fixed-rate stub can be replaced by a live service in the future. | Code review |

### 6.4 Performance

| ID | Requirement | Verification |
|---|---|---|
| NFR-PRF-01 | 95% of API requests shall respond within 500 ms for users with up to 1,000 subscriptions. | Load test |
| NFR-PRF-02 | The dashboard summary shall respond within 1 second for a user with 1,000 subscriptions. | Load test |

### 6.5 Reliability and Correctness

| ID | Requirement | Verification |
|---|---|---|
| NFR-REL-01 | Monthly totals shall use fixed exchange rates (TRY 1, USD 50, EUR 56), without intermediate rounding. The final result shall be rounded to two decimal places using half-up rounding. | API tests (TC-5.2-09, TC-5.2-10) |
| NFR-REL-02 | Division by 12 for yearly subscription prices shall not fail for non-terminating decimal values. | API test (TC-5.2-08) |
| NFR-REL-03 | Subscription names shall be unique per user after trimming and case-folding, including when concurrent requests occur. | API tests (TC-5.1-08, TC-5.1-09) and concurrency test |
| NFR-REL-04 | Unexpected server errors shall return a Problem response without crashing the application. | API test after the 500 INTERNAL_ERROR contract change |

### 6.6 Compatibility

| ID | Requirement | Verification |
|---|---|---|
| NFR-CMP-01 | The web frontend shall support current versions of Chrome, Firefox, and Edge. | UI tests with Playwright |
| NFR-CMP-02 | The frontend shall send the exact Accept-Language values `tr-TR` or `en-US`. | UI and API tests |

---
---

## 7. Constraints

- The initial release shall support TRY, USD, and EUR only.
- The initial release shall support Turkish and English only.
- Currency conversion shall use mock exchange rates.
- Banking integrations and payment processing are outside the initial scope.
- Real identity-provider implementation is deferred.
- The system shall follow the repository's Git workflow and pull-request review process.

---

## 8. Sprint 2 Requirements Status

Sprint 2-specific requirements shall be confirmed through Product Backlog refinement.

The following items require further review:

- Sprint 2 user stories and acceptance criteria
- Priority changes
- Dependencies between Sprint 2 stories
- Additional interface or API requirements
- Quality Non-Functional Requirements from QA
- Design review findings from Figma

This section shall be updated after Sprint 2 backlog refinement.

---

## 9. Open Issues

| ID | Open Issue | Owner | Status |
|---|---|---|---|
| OI-01 | Confirm Sprint 2-specific functional requirements | Product Owner | Pending |
| OI-02 | Integrate Quality NFRs | QA Team | Pending |
| OI-03 | Verify current mock exchange-rate fixture values | Development Team | Pending |
| OI-04 | Review Figma designs against requirements | Product Owner | Pending |

---

## 10. Acceptance and Traceability

Requirements shall be reviewed against the Product Backlog and acceptance criteria.

Each functional requirement shall be traceable to a user story or issue.

QA shall verify the implemented functionality against the approved acceptance criteria.

The SRS shall be updated when Sprint 2 requirements are refined or approved.
