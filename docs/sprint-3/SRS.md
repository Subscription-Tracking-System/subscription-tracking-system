# Software Requirements Specification (SRS)
## Subscription Tracking System – Sprint 3 Addendum

**Document Version:** 0.7  
**Status:** Draft – For Team Review (updated after MVP validation on 13 December 2026)  
**Team:** Team 5 – SENG 321  
**Project:** Subscription Tracking System  
**Related Document:** Sprint 2 SRS

---

## 1. Purpose

This document extends the Sprint 2 Software Requirements Specification (SRS) by defining the additional scope, functional requirements, acceptance criteria, business rules, and known limitations for Sprint 3.

The existing Sprint 2 requirements remain valid unless explicitly changed by an approved requirement update.

## 2. Sprint 3 Scope

Sprint 3 expands the subscription tracking system with the following capabilities:

1. Subscription categories and category-based charts.
2. Free-trial tracking.
3. Payment calendar and reminders.
4. Twelve-month expense forecast.
5. Monthly budget limits and warnings.
6. Scenario simulator.
7. Smart savings assistant.
8. One-click subscription addition from a predefined list.
9. Persistent database storage.
10. User registration, sign-in, and user-scoped data.

## 3. User Stories and Acceptance Criteria

### US-07: Subscription Categories and Category Chart

**User Story:**

As a user, I want to assign categories to my subscriptions and view category-based spending so that I can understand where my money goes.

**Acceptance Criteria:**
- Users can assign a category to a subscription.
- Users can view subscriptions grouped by category.
- The dashboard displays a category-based spending chart.
- Category totals are calculated using the applicable subscription amounts.
- The chart reflects changes when subscriptions are added, updated, or deleted.

### US-08: Free-Trial Tracking

**User Story:**

As a user, I want to track free-trial periods so that I can identify trials that may soon become paid subscriptions.

**Acceptance Criteria:**
- Users can identify a subscription as a free trial.
- Trial information includes the relevant trial end date.
- The system displays trial status and end-date information.
- The user can identify trials approaching their end date.
- Trial information remains associated with the relevant subscription.
- While a free trial is active, the subscription row and detail panel display **“First charge”** using the first paid payment date supplied by the forecast; they do not present a free payment date inside the trial as a renewal date.
- After the trial ends, or when the forecast contains no upcoming payment, the subscription row displays **“Renews”** as usual.
- The first-charge date is sourced from the forecast rather than independently recalculated in the UI.
- When a user cancels a free-trial subscription before its first charge, the system displays the message: **“You avoided a future charge of {amount} by canceling your free trial.”**
- For an uncharged free trial, the system must not describe the upcoming charge amount as money already saved (for example, it must not display “You saved {amount}”).
- The avoided-charge amount must correspond to the upcoming payment that would have been charged if the trial had not been canceled.

### US-09: Payment Calendar and Reminders

**User Story:**

As a user, I want to see upcoming subscription payments in a calendar and receive reminders so that I do not miss payment dates.

**Acceptance Criteria:**
- The system displays upcoming payment dates in a calendar.
- Users can identify which subscription is associated with each payment.
- The system supports reminder notifications 1, 3, or 7 days before a payment or trial end date.
- A reminder is due only when the relevant payment or trial end is exactly 1, 3, or 7 days away.
- Email and browser-based reminders are included in the Sprint 3 scope.
- The Reminders dialog provides a **“Send a test notification”** action so users can check notification permission and delivery immediately without waiting for a scheduled reminder.
- On Android Chrome, browser notifications are delivered through a registered service worker; desktop browsers retain the existing notification behavior.
- If the browser cannot display a notification, the UI communicates that it could not be shown.
- Reminder information is associated with the relevant user's subscriptions.

### US-10: Twelve-Month Forecast

**User Story:**

As a user, I want to see a twelve-month subscription expense forecast so that I can plan my future spending.

**Acceptance Criteria:**
- The system calculates an estimated subscription expense for the next twelve months.
- The forecast uses the available subscription amounts and billing cycles.
- The forecast presents future expenses in a clear monthly format.
- Changes to subscription information are reflected in the forecast.
- Forecast values are estimates and do not represent actual future bank transactions.

### US-11: Monthly Budget Limit and Warning

**User Story:**

As a user, I want to define a monthly subscription budget and receive warnings when spending approaches or exceeds it so that I can control my expenses.

**Acceptance Criteria:**
- Users can define a monthly budget limit.
- The system calculates the relevant monthly subscription spending.
- The system compares spending with the defined budget.
- The system displays a `WARNING` status when monthly spending reaches 80% of the budget limit.
- The system displays an `EXCEEDED` status when monthly spending exceeds the budget limit.
- The displayed budget status is updated when subscription information changes.

### US-12: Scenario Simulator

**User Story:**

As a user, I want to simulate cancelling a subscription so that I can understand the potential savings before making a decision.

**Acceptance Criteria:**
- Users can select an existing subscription for simulation.
- The system uses the selected subscription's available price and billing-cycle information in the simulation.
- The system calculates the estimated savings based on the selected subscription.
- The result is presented in a clear and understandable format.
- The simulation provides an estimate of the potential savings without actually cancelling the subscription.
- The simulation does not modify the user's stored subscription data.
- Users can review the simulation result without committing to any changes.

### US-13: Smart Savings Assistant

**User Story:**

As a user, I want to receive rule-based savings suggestions so that I can identify opportunities to reduce subscription expenses.

**Acceptance Criteria:**
- The assistant evaluates available subscription information using defined rules.
- It supports the following rules:
  - `TRIAL_ENDING`: A free trial is approaching its end date.
  - `BUDGET_EXCEEDED`: Monthly spending exceeds the user's budget.
  - `PRICE_INCREASE`: A subscription price has increased.
  - `SAME_CATEGORY`: Two or more subscriptions belong to the same category, excluding `OTHER`.
  - `HIGH_SHARE`: One subscription accounts for more than 40% of the monthly subscription total, provided that the user has at least two active subscriptions.
- The assistant provides relevant savings suggestions when these conditions are identified.
- Suggestions are presented to the user with understandable explanations.
- Suggestions do not automatically modify, pause, or cancel subscriptions.

### US-14: One-Click Subscription Addition

**User Story:**

As a user, I want to select a subscription from a predefined list so that I can add commonly used services more easily and quickly.

**Acceptance Criteria:**
- The system provides a predefined list of popular subscription services.
- Each predefined service includes its name, display color, category, currency, and billing cycle.
- Users can search for and select a service from the predefined list.
- When a service is selected, its name, category, currency, and billing cycle are automatically populated in the subscription form.
- Users must manually enter the subscription price and renewal date.
- Users can review and edit all populated information before saving.
- Selecting a predefined service does not automatically save the subscription.
- Real service logos are not required for this release.

**Scope Clarification:** The predefined subscription catalog contains the service name, display color, category, currency, and billing cycle. These fields are automatically populated when a user selects a service. The user must enter the subscription price and renewal date manually. All fields can be reviewed and edited before saving.

## 4. Persistent Database Requirements

### S3-DB-01: Persistent Storage

The system shall store subscription data in a persistent SQLite database.

**Acceptance Criteria:**
- Subscription records are stored persistently.
- Data remains available after the application is restarted.
- Database schema changes are handled through schema migrations.
- The application uses the database instead of relying only on temporary in-memory storage.

### S3-DB-02: User Data Ownership

The system shall associate subscription data with the relevant user.

**Acceptance Criteria:**
- Each user's subscription records are associated with that user.
- Users can access their own subscription data.
- Users cannot access another user's private subscription records through normal application operations.

## 5. Authentication Requirements

### S3-AUTH-01: Registration and Sign-In

The system shall support user registration and sign-in.

**Acceptance Criteria:**
- A user can register an account.
- A registered user can sign in.
- Authentication is required for access to user-specific data.
- Subscription data is scoped to the authenticated user.
- Authentication failures are handled without exposing private account information.

## 6. Business Rules

- Existing Sprint 2 business rules remain applicable unless explicitly updated.
- Subscription calculations continue to use the existing billing-cycle rules.
- Forecasts and savings simulations are estimates, not actual financial transactions.
- Scenario simulations must not modify stored subscription records.
- Savings suggestions must not automatically cancel, pause, or change subscriptions.
- User-specific subscription data must remain isolated between accounts.
- Reminder schedules must be associated with the correct user's subscriptions.
- The test-notification action is an immediate diagnostic and does not replace scheduled reminder delivery.
- The predefined subscription catalog contains the service name, display color, category, currency, and billing cycle.
- The service name, category, currency, and billing cycle are automatically populated when a predefined service is selected.
- The user must enter the subscription price and renewal date.
- The user must be able to review and edit the information before saving.
- Savings suggestions are generated based on available subscription information and defined rules.
- The `WARNING` budget status is triggered when monthly spending reaches 80% of the budget limit.
- The `EXCEEDED` budget status is triggered when monthly spending exceeds the budget limit.
- `SAME_CATEGORY` identifies two or more subscriptions in the same category, excluding `OTHER`.
- `HIGH_SHARE` identifies a subscription accounting for more than 40% of the monthly subscription total when the user has at least two active subscriptions.
- When a free-trial subscription is canceled before its first charge, the UI must describe the amount as an avoided future charge, not as money already saved.
- The avoided-charge amount for an uncharged free trial must match the upcoming payment that would otherwise have been charged.

## 7. Known Limitations

The following limitations are documented for the current release:

1. Currency conversion uses fixed test rates: USD = 50 and EUR = 56.
2. Password reset is not included in Release 1.
3. Email verification is not included in Release 1.
4. Reminder delivery depends on the configured email and browser notification environment. Android Chrome browser notifications require the registered service worker; iOS Safari notifications require the web app to be added to the Home Screen on supported iOS versions.
5. Scheduled email reminder delivery and persistence after a server restart depend on the deployment environment and its available services/storage. The current Render free-plan behavior has been reported by the team as a limitation; a deployment decision is pending. This does not remove the functional requirement for persistent storage or scheduled reminders.
6. The immediate test-notification action verifies browser notification capability; it does not prove that a future scheduled reminder will be delivered.
5. Forecasts and scenario simulations are estimates and do not execute real financial transactions.
6. The predefined subscription list does not require real service logos.
7. The system does not automatically cancel subscriptions on behalf of users.
8. Browser push notifications may not appear on some Windows configurations due to OS-level permission or Focus Assist settings; email reminders remain the primary notification channel.

**Database Note:** Subscription data is stored in SQLite and is required to remain available after an application restart. Deployment must provide durable storage for the database file (for example, a persistent volume); an ephemeral free hosting filesystem does not satisfy this acceptance criterion.

## 8. Validation Plan

The Product Owner shall validate the deployed MVP against the requirements and acceptance criteria documented in this SRS.

Validation shall begin when the live application URL is available.

The validation process shall record:

- Requirement or user story ID.
- Expected behavior.
- Observed behavior.
- Pass or Fail status.
- Relevant notes and evidence.
- Known limitations and outstanding issues.

A separate **MVP Validation Report** shall be prepared after testing the deployed application.

## 9. Requirements Traceability

| User Story | Feature |
|---|---|
| US-07 | Categories and category chart |
| US-08 | Free-trial tracking |
| US-09 | Payment calendar and reminders |
| US-10 | Twelve-month forecast |
| US-11 | Monthly budget and warning |
| US-12 | Scenario simulator |
| US-13 | Smart savings assistant |
| US-14 | One-click subscription addition |

Persistent database and authentication requirements are documented separately in Sections 4 and 5.

**Requirement Numbering Note:** The team announcement refers to FR-14 through FR-19, while the scope-addition document uses a different starting point for the new functional requirement numbering. The final FR identifiers and their traceability mapping must be confirmed against the team's agreed scope and OpenAPI specification before approval.

## 10. Validation Follow-up from 13 December 2026

The Product Owner's MVP validation report records the following clarifications and follow-up items:

- The observed TRY 0.00 twelve-month forecast was expected in the tested case because the next Netflix renewal date (13 December 2027) fell outside the displayed forecast window (December 2026–November 2027). This observation is not, by itself, evidence of a forecast calculation defect.
- The team reported Android Chrome notification and free-trial first-charge display fixes in PR #150. The PR is open and awaiting review; the changes must be independently revalidated after merge.
- Scheduled email reminder delivery and persistence after a server restart remain open deployment checks because the current Render free-plan environment was reported to impose limitations. The team must decide on an appropriate deployment/storage arrangement and verify the acceptance criteria in that environment.
- The dedicated free-trial cancellation flow and avoided-charge message still require validation.

## 11. Approval Status

This document is a Sprint 3 requirements addendum submitted for team review.

Final approval requires confirmation of:

- Functional requirement numbering.
- Consistency of the one-click subscription fields with the agreed Product Owner scope.
- Review and independent revalidation of PR #150.
- Confirmation of durable database storage and scheduled email delivery in the selected deployment environment.
- Consistency with the agreed Sprint 3 scope.
- Consistency with the implemented API and deployed MVP.

**Document Status:** Draft – Pending Team Review


---

## 12. Sprint 4 Finalization Addendum – Product Owner Draft (16 December 2026)

This addendum records the intended final-release scope and the acceptance criteria required for final validation. It does not replace the detailed Sprint 3 requirements above. Items are marked as requirements or validation gates; an issue is not considered resolved solely because a fix is planned.

### 12.1 Final Release Scope

The final MVP demonstration includes:
- Account registration and sign-in.
- Subscription creation and management.
- Dashboard totals, category breakdown, and expense forecast.
- Monthly budget and budget status.
- Payment calendar.
- Browser/email reminder settings and an immediate test-notification flow.
- Password reset.
- Existing free-trial, savings-assistant, and simulation capabilities where relevant to the final product walkthrough.

**Password-reset scope correction:** The earlier statement in Section 7 that password reset is not included in Release 1 is superseded for the final MVP scope if the merged implementation is present in the release candidate. The password-reset workflow must be validated end-to-end before the final report is marked PASS. Email verification remains outside the demonstrated scope unless separately approved.

### 12.2 Authentication – Password Reset (Final MVP)

**User Story:** As a registered user, I want to reset my password through the password-reset flow so that I can regain access when I forget my credentials.

**Acceptance Criteria:**
- A user can request a password-reset link using the account email address.
- The application provides safe, understandable feedback for the request without exposing whether an account exists.
- A valid, unexpired reset link opens the password-reset form.
- The user can submit a new password that satisfies the application's password rules.
- A successful reset updates the credential and allows sign-in with the new password.
- The old password must no longer authenticate after a successful reset.
- Invalid, expired, already-used, or otherwise unusable reset tokens are rejected with clear feedback.
- Concurrent or overlapping reset operations must not leave a partially updated credential or permit an obsolete reset token to overwrite a newer password.
- Password-reset tokens and credentials must not be exposed in UI messages or logs.
- Final validation must include request, link, successful reset, new-password sign-in, old-password rejection, and invalid/expired-token behavior.

### 12.3 Sprint 4 Notification and Accessibility Defect Acceptance

The following QA findings require fix verification and retest evidence before they can be marked resolved:

| Issue | Defect / acceptance requirement | Required verification |
|---|---|---|
| #155 | An asynchronous browser-notification error must not leave a success message visible. | Force an asynchronous notification error and verify failure feedback replaces/avoids success feedback; verify ordinary denied-permission behavior. |
| #156 | Dismissing the browser permission prompt (permission remains `default`) must not be reported as a permanent block. | Dismiss the prompt; verify the UI explains permission was not granted yet and allows retry; verify actual `denied` state gives site-settings guidance. |
| #160 | Concurrent tabs must not submit duplicate reminder notification requests for the same reminder/day. | Run the same due reminder in two tabs; verify a single effective submission across tabs and that failed attempts remain retryable. |
| #161 | Notification success feedback must meet WCAG AA contrast. | Re-run axe/accessibility contrast check on the final visible success state and record a contrast ratio of at least 4.5:1 for normal text. |

**Status rule:** The table defines acceptance criteria only. The GitHub issue state and merged fix must be checked at final validation time. Do not mark an item resolved until its issue is closed and the relevant fix is present in the release candidate with retest evidence.

### 12.4 Final Validation Environments

The Product Owner shall validate the release candidate using the live deployment when available and a local Docker deployment as the fallback/reproducible environment. Record the exact commit SHA, environment, browser/device profile, test account type (synthetic only), result, and evidence for each check.

Physical Android notification delivery is optional for the jury demonstration unless a physical-device test is explicitly required. Browser notification behavior tested in desktop/mobile emulation must not be described as proof of physical Android delivery.

### 12.5 Deployment and Known Limitations

- Render Free may sleep after inactivity and may have ephemeral storage behavior. A sleeping service may require wake-up time; ephemeral database storage may reset data after deploy/restart. Do not claim durable production persistence unless a persistent disk/database is configured and verified.
- The demo must use a synthetic account and non-sensitive sample subscription data.
- If the live Render service is asleep or unavailable, use the local Docker deployment with the same release-candidate commit and pre-seeded/demo data.
- Browser notification support depends on browser permission, service-worker support, and operating-system settings. Physical Android delivery remains an optional separately recorded check.
- Forecast and simulator values are estimates, not actual bank transactions.
- Any remaining open Sprint 4 issue must be explicitly listed as an unresolved defect or accepted limitation; it must not silently disappear from the release report.

### 12.6 Final Approval Gate

The final SRS is ready for approval when:
1. Password-reset behavior is confirmed against the release candidate.
2. Issues #155, #156, #160, and #161 are verified against their acceptance criteria and their actual GitHub states are recorded.
3. All final demo workflows pass in Docker or live deployment.
4. Render and optional physical-device limitations are disclosed.
5. The Final MVP Validation Report and jury demo script refer to the same release-candidate commit and delivered scope.

**Addendum status:** Product Owner draft – pending engineering verification and team review.
