# Subscription Tracking System
# Sprint 3 – Software Requirements Specification (SRS) Addendum

**Document Version:** 0.2  
**Status:** Draft – Sprint 3  
**Team:** Team 5  
**Related Document:** Sprint 2 SRS  
**Branch:** `docs/sprint-3-srs-clean`

---

## 1. Purpose

This document extends the Sprint 2 Software Requirements Specification (SRS) by defining the additional scope, functional requirements, user stories, acceptance criteria, data management expectations, and known limitations for Sprint 3.

The purpose of Sprint 3 is to expand the subscription tracking application with additional subscription management and financial planning capabilities while maintaining the requirements established in the previous sprint.

This document should be read together with the existing Sprint 2 SRS.

## 2. Sprint 3 Scope

Sprint 3 introduces the following capabilities:

1. Subscription categories and category-based charts.
2. Free-trial tracking.
3. Payment calendar and reminders.
4. Twelve-month expense forecast.
5. Monthly budget limits and warnings.
6. Scenario simulation.
7. Smart savings suggestions.
8. One-click subscription creation from a predefined list.
9. Persistent database storage and data management.
10. User registration, login, and user-scoped data access.

The application continues to support the existing subscription management functionality defined in the Sprint 2 SRS.

## 3. User Stories and Acceptance Criteria

### US-07: Subscription Categories and Category Chart

**User Story**

As a user, I want to organize my subscriptions into categories and view their distribution so that I can understand where my subscription expenses are concentrated.

**Acceptance Criteria**

- Users can assign a category to a subscription.
- Users can view subscriptions grouped by category.
- The dashboard displays a category-based chart.
- The chart reflects the user's subscription data.
- Category information is associated with the relevant subscription.

### US-08: Free-Trial Tracking

**User Story**

As a user, I want to track free-trial subscriptions so that I can identify trials before they become paid subscriptions.

**Acceptance Criteria**

- Users can identify a subscription as a free trial.
- Trial information and relevant dates are stored.
- Users can view their trial subscriptions.
- The application can identify trials approaching their end date.
- Trial-related information is included in the relevant reminder functionality.

### US-09: Payment Calendar and Reminders

**User Story**

As a user, I want to view upcoming subscription payments in a calendar and receive reminders so that I can prepare for upcoming expenses.

**Acceptance Criteria**

- Users can view upcoming payment dates in a calendar.
- Payment information is based on subscription billing dates and billing cycles.
- Users can receive in-app reminders.
- The application supports email and browser reminders.
- Reminder timing supports 1, 3, or 7 days before the relevant payment date, as configured by the application.
- Reminder information is associated with the relevant user and subscription.

### US-10: Twelve-Month Expense Forecast

**User Story**

As a user, I want to see a twelve-month subscription expense forecast so that I can understand my expected future subscription costs.

**Acceptance Criteria**

- The application displays a twelve-month forecast.
- Forecast calculations use the user's existing subscription information.
- Monthly and yearly billing cycles are taken into account.
- The forecast is presented in the selected base currency using the application's available exchange-rate data.
- The forecast is informational and does not execute payments.

### US-11: Monthly Budget Limit and Warning

**User Story**

As a user, I want to define a monthly subscription budget and receive a warning when my expenses exceed it so that I can control my spending.

**Acceptance Criteria**

- Users can define a monthly budget limit.
- The application calculates the relevant monthly subscription expenses.
- The application compares expenses with the defined budget.
- Users receive a warning when the budget limit is exceeded.
- Budget information is associated with the relevant user.

### US-12: Scenario Simulator

**User Story**

As a user, I want to simulate the effect of cancelling a subscription so that I can understand how much money I could save.

**Acceptance Criteria**

- Users can select a subscription for simulation.
- The application calculates the potential savings from the selected scenario.
- The result is presented as an estimated saving.
- The simulation does not cancel or modify the actual subscription.
- The simulation does not perform real financial transactions.

### US-13: Smart Savings Assistant

**User Story**

As a user, I want to receive suggestions about my subscription spending so that I can identify potential savings.

**Acceptance Criteria**

- The application evaluates subscription information using predefined rules.
- The application can identify relevant savings opportunities.
- Suggestions may include:
  - A yearly plan being cheaper than the equivalent monthly plan.
  - A subscription that has been paused for three months.
  - A free trial approaching its end date.
  - A monthly budget being exceeded.
  - A subscription price increase.
  - High spending within a subscription category.
- Suggestions are informational.
- The application does not automatically change or cancel subscriptions.

### US-14: One-Click Subscription Creation

**User Story**

As a user, I want to select a subscription from a predefined list so that I can create a subscription entry more quickly.

**Acceptance Criteria**

- Users can select a service from a predefined list.
- Selecting a service pre-fills the available service information.
- The predefined list includes the service name and color.
- Real service logos are not required.
- Users can review and complete the remaining subscription information.
- The user can save the subscription after providing the required information.

## 4. Additional Functional Requirements

The following requirements extend the functional requirements defined in the Sprint 2 SRS.

**FR-13: Subscription Categories**

The system shall allow users to organize subscriptions into categories and display category-based expense information.

**FR-14: Free-Trial Management**

The system shall support the identification and tracking of free-trial subscriptions and their relevant dates.

**FR-15: Payment Calendar and Reminders**

The system shall display upcoming subscription payment dates and support in-app, email, and browser reminders.

**FR-16: Expense Forecast**

The system shall provide a twelve-month subscription expense forecast based on available subscription information.

**FR-17: Budget Management**

The system shall allow users to define a monthly budget limit and provide a warning when the relevant expenses exceed that limit.

**FR-18: Scenario Simulation and Savings Suggestions**

The system shall provide subscription cancellation simulations and predefined savings suggestions without automatically modifying subscriptions or performing financial transactions.

**FR-19: One-Click Subscription Creation**

The system shall provide a predefined subscription list that allows users to start creating a subscription entry using pre-filled service information.

**Note:** The FR numbering must be checked against the team's agreed requirements list before final merge. The team announcement refers to FR-14–FR-19, while the scope-addition document uses FR-13–FR-19.

## 5. Persistent Database and Data Management

Sprint 3 introduces persistent database storage.

The system shall:

- Store subscription data persistently.
- Retain data after application restarts.
- Use a persistent SQLite database.
- Apply database schema migrations where required.
- Associate user-owned data with the relevant user account.
- Ensure that users can access only their own protected data.
- Preserve existing subscription information when the application restarts.

The persistent database implementation is associated with the Sprint 3 database work.

## 6. Authentication and User Accounts

Sprint 3 introduces local user account functionality.

The system shall:

- Allow users to register an account.
- Allow registered users to log in.
- Associate subscription data with the authenticated user.
- Restrict access to user-scoped data.
- Protect authenticated application operations.

Password reset and email verification are not included in the Release 1 scope.

## 7. Reminder Requirements

The system shall support reminders for relevant subscription events.

Reminder capabilities include:

- Upcoming subscription payments.
- Free-trial end dates.
- In-app notifications.
- Email reminders.
- Browser reminders.

Reminder timing includes 1, 3, or 7 days before the relevant event, according to the implemented reminder configuration.

## 8. Known Limitations

The following limitations are known for the current Release 1 scope:

1. **Exchange Rates:** The application uses fixed test exchange rates of USD 50 and EUR 56. These are not live exchange rates.
2. **Password Reset:** Password reset functionality is not included in Release 1.
3. **Email Verification:** Email verification is not included in Release 1.
4. **Scenario Simulation:** Scenario simulation provides estimates only. It does not cancel subscriptions or modify actual subscription data.
5. **Savings Suggestions:** Suggestions are based on predefined rules and should not be interpreted as automated financial decisions.
6. **Payment Processing:** The application does not process real subscription payments.
7. **Subscription Cancellation:** The application does not automatically cancel subscriptions with external service providers.
8. **Predefined Service List:** One-click subscription creation uses service names and colors; real logos are not required.
9. **Forecasting:** Forecast results depend on the subscription information and exchange-rate data available to the application.

## 9. Requirements Traceability

| User Story | Feature | Related Requirement |
|---|---|---|
| US-07 | Categories and category chart | FR-13 |
| US-08 | Free-trial tracking | FR-14 |
| US-09 | Payment calendar and reminders | FR-15 |
| US-10 | Twelve-month forecast | FR-16 |
| US-11 | Monthly budget and warning | FR-17 |
| US-12 | Scenario simulator | FR-18 |
| US-13 | Smart savings assistant | FR-18 |
| US-14 | One-click subscription creation | FR-19 |

Persistent database and authentication requirements are additional Release 1 infrastructure requirements and are also documented in Sections 5 and 6.

## 10. Relationship to Sprint 2 SRS

This document extends the existing Sprint 2 SRS rather than replacing it.

All previously defined Sprint 2 requirements remain applicable unless explicitly changed by an approved requirement update.

The Sprint 3 requirements add new application capabilities while maintaining the existing subscription management, currency, localization, and dashboard requirements.

## 11. Validation

The Sprint 3 MVP shall be validated against the requirements and acceptance criteria documented in this addendum.

Validation shall be performed using the deployed MVP once the live URL is available.

A separate MVP Validation Report shall record:

- The requirement or user story tested.
- The expected behavior.
- The observed behavior.
- Pass or fail status.
- Known limitations and outstanding issues.

**Document Status:** Draft – pending team review and approval.
