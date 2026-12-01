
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

---

# 12. Sprint 3 — First Release MVP Scope

## 12.1 Sprint 3 Scope Overview

Sprint 3 expands the Subscription Tracking System with additional subscription management, financial planning, reminder, and data persistence capabilities.

The First Release MVP includes the following features:

- Subscription categories and category-based charts
- Free-trial tracking
- Payment calendar and reminders
- Email and browser notification support
- 12-month spending forecast
- Monthly budget limits and warnings
- One-click subscription creation from a predefined list
- Scenario simulation
- Smart savings assistant
- Persistent database storage and user-scoped data management

All features shall follow the existing authentication, resource ownership, localization, and currency rules defined in this SRS.

## 12.2 Sprint 3 User Stories and Acceptance Criteria

### US-07: Subscription Categories and Category Chart

**User Story:**

As a user, I want to organize my subscriptions into categories and view category-based spending so that I can understand where my money is going.

**Acceptance Criteria:**

- Users shall be able to assign a category to a subscription.
- Users shall be able to view their subscriptions grouped by category.
- The dashboard shall display a category-based spending chart.
- Category totals shall be calculated using the monthly equivalent of subscriptions.
- Only ACTIVE subscriptions shall contribute to spending totals.
- Category information shall be stored persistently.

### US-08: Free-Trial Tracking

**User Story:**

As a user, I want to track free trials so that I can identify trials that are approaching their end dates.

**Acceptance Criteria:**

- Users shall be able to mark a subscription as a free trial.
- Users shall be able to specify the trial end date.
- The system shall display trial information and its end date.
- The system shall identify trials approaching their end date.
- Trial information shall remain available after an application restart.

### US-09: Payment Calendar and Reminders

**User Story:**

As a user, I want to view upcoming subscription payments in a calendar and receive reminders so that I do not miss payment dates.

**Acceptance Criteria:**

- The system shall display upcoming subscription payment dates in a calendar.
- Users shall be able to identify which subscription is associated with each payment.
- The system shall provide in-app reminders for upcoming payments.
- The system shall support the configured email or browser notification mechanism.
- Reminder information shall be associated with the relevant user.
- The system shall not claim that an email or push notification was delivered unless the configured service confirms it.

### US-10: 12-Month Spending Forecast

**User Story:**

As a user, I want to see a 12-month subscription spending forecast so that I can plan my future expenses.

**Acceptance Criteria:**

- The system shall calculate a forecast for the next 12 months.
- The forecast shall use subscription prices, billing cycles, renewal dates, and statuses.
- Only ACTIVE subscriptions shall be included in the forecast.
- Yearly subscriptions shall be represented according to their billing dates and monthly equivalent calculations.
- The forecast shall be displayed in the selected base currency using the configured mock exchange rates.
- The forecast shall be recalculated when relevant subscription information changes.

### US-11: Monthly Budget Limit and Warning

**User Story:**

As a user, I want to define a monthly subscription budget and receive a warning when my spending exceeds it.

**Acceptance Criteria:**

- Users shall be able to define a monthly budget limit.
- The system shall compare monthly subscription spending against the configured budget.
- The dashboard shall display the current budget status.
- The system shall show a warning when spending exceeds the budget limit.
- Budget information shall be stored persistently and associated with the relevant user.

### US-12: Scenario Simulator

**User Story:**

As a user, I want to simulate subscription cancellation scenarios so that I can understand potential savings before making a decision.

**Acceptance Criteria:**

- Users shall be able to select subscriptions for a cancellation scenario.
- The simulator shall calculate the estimated monthly savings.
- The simulator shall calculate the estimated yearly savings.
- The results shall be displayed without modifying actual subscription records.
- Users shall be able to review the scenario results before taking any real action.

### US-13: Smart Savings Assistant

**User Story:**

As a user, I want to receive rule-based savings suggestions so that I can identify opportunities to reduce subscription expenses.

**Acceptance Criteria:**

- The system shall evaluate subscription information using predefined savings rules.
- The assistant shall identify when a yearly plan is cheaper than paying monthly, when sufficient pricing information is available.
- The assistant shall identify subscriptions that have remained paused for three months.
- The assistant may identify other configured opportunities, such as approaching trial end dates, budget limit warnings, and price increases.
- Suggestions shall explain the reason behind each recommendation.
- Suggestions shall not automatically cancel, pause, or modify subscriptions.

### US-14: One-Click Subscription Creation

**User Story:**

As a user, I want to select a subscription from a predefined list so that I can create a subscription more quickly.

**Acceptance Criteria:**

- The system shall provide a predefined list of popular subscription services.
- Each predefined item shall contain a service name and a color.
- Real service logos shall not be required for the MVP.
- Selecting an item shall prefill the subscription name and applicable predefined information.
- Users shall be able to enter or edit the remaining required subscription details.
- The user shall confirm the information before creating the subscription.

## 12.3 Persistent Database and Data Management

The First Release MVP shall use persistent database storage instead of temporary in-memory storage.

**Requirements:**

- User data shall be stored persistently.
- Subscription records shall remain available after application restarts.
- Data shall be associated with the authenticated user.
- Users shall only access and modify their own records.
- The database shall support the data required for subscriptions, categories, budgets, free trials, payment calendar entries, predefined templates, savings rules, and scenario results.
- Database operations shall preserve data consistency.
- Existing authentication and resource ownership rules shall apply to all user-scoped data.

## 12.4 First Release MVP Scope Boundaries

The First Release MVP shall use the project's configured mock exchange-rate values.

The system shall not perform real banking transactions or connect to users' bank accounts.

The scenario simulator shall provide estimates only and shall not modify actual subscription records.

The smart savings assistant shall use predefined rules rather than unrestricted autonomous financial decisions.

Predefined subscription items shall use names and colors; real brand logos are not required.

Notification delivery shall depend on the configured email or browser notification integration.

## 12.5 Known Limitations

The following limitations shall be documented and verified against the final deployed MVP:

- Exchange-rate values are fixed test values and do not represent live market rates.
- Password reset is not included in the First Release MVP.
- Email verification is not included in the First Release MVP.
- Real banking API integration is not included.
- Automated subscription cancellation is not supported.
- Savings suggestions are rule-based and do not constitute financial advice.
- Email or browser notification delivery depends on the configured notification service.

Persistent database storage is included in the Sprint 3 MVP; data shall no longer be lost merely because the application restarts.

## 12.6 Sprint 3 Requirements Verification

Each Sprint 3 feature shall be validated against its corresponding user story and acceptance criteria.

The Product Owner shall review the deployed MVP after the live URL is provided and document the validation results in a separate MVP Validation Report.

The SRS and Product Backlog shall be updated to reflect the final implemented and approved First Release MVP scope.
