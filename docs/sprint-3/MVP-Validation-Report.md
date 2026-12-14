# MVP Validation Report
## Subscription Tracking System – Sprint 3

**Team:** Team 5 – SENG 321  
**Project:** Subscription Tracking System  
**Validation date:** 13 December 2026  
**Environment:** Deployed Render MVP; mobile and desktop browsers  
**Validation role:** Product Owner  
**Reference:** Sprint 3 SRS v0.6  
**Status:** Final – Product Owner Validation

---

## 1. Purpose

This report records Product Owner validation of the deployed MVP against the Sprint 3 requirements and acceptance criteria. It summarizes the tested workflows, observed results, and remaining known limitations.

## 2. Executive Summary

The Product Owner tested the principal MVP workflows, including subscription management, category-based spending, budget thresholds, free-trial tracking, payment calendar and reminders, forecasting, scenario simulation, savings recommendations, predefined subscription selection, authentication, account data separation, and application restart behavior.

The tested workflows passed. Two earlier observations were also addressed by the team in PR #150, which has since been merged:
- Android Chrome browser notifications now use a service worker and include an immediate test-notification control.
- During a free trial, the subscription card displays the first paid charge date rather than a renewal date that falls within the trial period.

The Render Free deployment has a documented infrastructure limitation: data may be reset after a server restart, deployment, or inactivity-related spin-down. The application-level restart check performed during this validation should not be interpreted as proof of persistence across those infrastructure events.

## 3. Validation Results

| Requirement / Area | Feature | Result |
|---|---|---|
| US-07 | Categories and category chart | PASS |
| US-08 | Free-trial tracking and first-charge display | PASS |
| US-09 | Payment calendar and notifications | PASS |
| US-10 | Twelve-month forecast and extended-date behavior | PASS |
| US-11 | Monthly budget, WARNING and EXCEEDED states | PASS |
| US-12 | Scenario simulator | PASS |
| US-13 | Smart Savings Assistant | PASS |
| US-14 | Predefined subscription selection | PASS |
| S3-AUTH-01 | Desktop login and logout | PASS |
| S3-DB-02 | User data isolation | PASS |
| Application-level restart | Data availability after restarting/reopening the application | PASS |

**Infrastructure limitation:** Persistence across Render server restarts, deployments, or spin-down events remains subject to the documented Render Free plan limitation.

## 4. Detailed Test Results

### 4.1 US-07 – Subscription Categories and Category Chart

**Result: PASS**

- Netflix was displayed under the Video & TV category.
- The Dashboard displayed category-based spending information.
- Monthly and yearly spending views were available.
- During the earlier test, Video & TV represented TRY 500.00 and 100% of the monthly subscription total.

### 4.2 US-08 – Free-Trial Tracking

**Result: PASS**

- A YouTube Premium subscription was created with the free-trial option enabled.
- The application displayed the free-trial status and remaining trial period.
- An earlier discrepancy showed a renewal date of 25 December 2026 while the trial end date was 31 December 2026.
- PR #150 addressed this display issue. During a trial, the subscription row and detail panel now display **First charge** using the first paid payment date from the forecast.
- The updated first-charge behavior was included in the team's merged fix and was covered by the subsequent validation.

### 4.3 US-09 – Payment Calendar and Reminders

**Result: PASS**

- The Payment Calendar opened and supported month navigation.
- Payment entries and amounts were displayed.
- Test email delivery was verified.
- Scheduled reminder delivery was tested successfully.
- Browser notification permission and notification delivery were tested.
- PR #150 fixed Android Chrome notification delivery by using a service worker and added a **Send a test notification** control.
- Reminder timing follows the configured 1-, 3-, or 7-day schedule for payments or trial endings.

### 4.4 US-10 – Twelve-Month Forecast

**Result: PASS**

- The forecast view was tested.
- Behavior for dates beyond the initial twelve-month overview was checked.
- An earlier zero-total forecast was consistent with the Netflix renewal date falling outside the displayed period (December 2026 through November 2027); this was clarified by the team and was not treated as a confirmed calculation defect.

### 4.5 US-11 – Monthly Budget Limit and Warning

**Result: PASS**

Budget configuration, persistence after refresh, and threshold behavior were tested.

Earlier observed checks:
- Budget TRY 800; monthly spending TRY 500; remaining budget TRY 300; usage 63%.
- Budget TRY 625; monthly spending TRY 500; usage 80%; the application displayed a WARNING message.
- Budget TRY 400; monthly spending TRY 500; usage 125%; the application displayed an exceeded-budget warning.

Additional EXCEEDED test:
- Monthly spending: TRY 50.
- Monthly budget: TRY 25.
- Budget usage: 200%.
- Amount over limit: TRY 25.
- Displayed message: **Budget exceeded (200%).**

The percentage and excess amount were calculated correctly.

### 4.6 US-12 – Scenario Simulator

**Result: PASS**

Netflix was selected in the scenario simulator.

Earlier observed simulation values:
- Current monthly expense: TRY 666.00
- Simulated monthly expense: TRY 0.00
- Estimated monthly savings: TRY 666.00
- Estimated annual savings: TRY 7,992.00

The simulator presented an estimate and did not execute an actual subscription cancellation.

### 4.7 US-13 – Smart Savings Assistant

**Result: PASS**

The Savings Assistant generated suggestions based on the available subscriptions, including suggestions related to subscription share and subscriptions in the same category. No automatic subscription cancellation or modification was observed.

### 4.8 US-14 – Predefined Subscription Selection

**Result: PASS**

The predefined catalog included services such as Netflix, YouTube Premium, Disney+, Amazon Prime, BluTV, Exxen, Gain, and TOD.

Selecting a predefined service populated the relevant service information in the form. Price and renewal date remained fields for user input.

### 4.9 S3-AUTH-01 – Desktop Authentication

**Result: PASS**

Desktop login and logout were tested successfully.

### 4.10 S3-DB-02 – User Data Ownership and Isolation

**Result: PASS**

A second account was used to verify data separation. The second account did not display the first account's private Netflix or YouTube Premium subscription records.

### 4.11 Application Restart Behavior

**Result: PASS – APPLICATION-LEVEL CHECK**

The application was restarted/reopened during validation and the expected subscription data remained available.

**Scope note:** This result records the application-level check performed by the Product Owner. It does not establish persistence across Render server restarts, deployments, or inactivity-related spin-down events.

## 5. Observations and Follow-up Fixes

### 5.1 Temporary Subscription Visibility After Pause

During an earlier manual test, clicking Pause on Netflix produced a "Subscription not found" message, and the subscription temporarily disappeared from the list and Dashboard. After subsequent reloads and retrying the connection, Netflix appeared again.

The underlying cause was not established. This was reported in GitHub Issue #60 and should remain tracked as a potential visibility or data-consistency issue.

**Root Cause Identified & Fixed:** The issue was caused by Render Free Tier deleting the database while the client retained a valid JWT session. This auth vulnerability was tracked in #146, fixed in PR #147, and verified by QA to properly sign out the user.

### 5.2 Free-Trial First-Charge Display

The earlier mismatch between the trial end date and the displayed renewal date was addressed by PR #150. The updated interface displays **First charge** during the trial, using the first paid payment date from the forecast.

### 5.3 Android Browser Notifications

The earlier Android Chrome notification issue was addressed by PR #150. The implementation uses a service worker for Android-compatible notification display and provides an immediate test-notification control.

## 6. Known Limitations

- The deployed Render Free environment has no guaranteed persistent storage. Data may be reset after deployment, server restart, or inactivity-related spin-down.
- Currency conversion uses fixed test rates: USD = 50 TRY and EUR = 56 TRY.
- Forecasts and scenario simulations are estimates, not actual financial transactions.
- The application does not automatically cancel subscriptions.
- Scheduled reminder delivery depends on the configured email and browser notification environment.

## 7. Overall Assessment

The Product Owner validation confirmed successful operation of the main Sprint 3 workflows in the tested environment. The category chart, budget configuration and thresholds, scenario simulator, savings recommendations, predefined subscription selection, calendar, notifications, authentication, account data isolation, and application-level restart behavior passed the reported checks.

The earlier free-trial date display and Android Chrome notification findings were addressed by PR #150. The temporary subscription visibility observation after the Pause action remains documented for follow-up.

The Render Free infrastructure limitation must be distinguished from application-level restart testing and remains a deployment limitation rather than a confirmed application-level validation failure.

## 8. Conclusion

Based on the completed Product Owner test scenarios, the MVP passed the tested Sprint 3 functional workflows.

**Final Validation Status: PASS WITH OBSERVATIONS**

The remaining observation concerns temporary subscription visibility after the Pause action. Render Free storage limitations remain documented and should be considered in release and deployment decisions.

**Prepared by:** Product Owner – Team 5  
**Document:** MVP Validation Report  
**Status:** Final – Product Owner Validation
