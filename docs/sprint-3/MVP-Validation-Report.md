# MVP Validation Report
## Subscription Tracking System – Sprint 3

**Team:** Team 5 – SENG 321  
**Project:** Subscription Tracking System  
**Validation date:** 13 December 2026  
**Report update:** 13 December 2026 (follow-up team update; PR #150 awaiting review)  
**Environment:** Live Render deployment, mobile browser; desktop login/logout additionally confirmed by a team member  
**Reference:** Sprint 3 SRS v0.6  
**Validation type:** Product Owner manual validation and documented team confirmation

---

## 1. Purpose

This report records the Product Owner's manual validation of the deployed MVP against the Sprint 3 requirements and acceptance criteria in the Software Requirements Specification (SRS). It summarizes observed behavior, successful checks, issues requiring investigation, and requirements that could not be fully verified during the validation period.

## 2. Test Environment and Data

- Application: Subscription Tracking System
- Deployment: Render
- Primary validation platform: Mobile browser
- Test currency: TRY
- Test date: 13 December 2026
- Test data observed during validation:
  - Netflix: active, TRY 500/month
  - YouTube Premium: active, TRY 30/month after the free-trial flag was removed and the price was updated
  - Monthly budget: TRY 800

## 3. Executive Summary

The deployed MVP demonstrated the main Sprint 3 capabilities, including subscription management, category-based spending, budget thresholds, scenario simulation, free-trial information, savings suggestions, predefined subscription selection, payment calendar entries, and user-scoped data.

The following were successfully verified during manual testing:
- Category chart and monthly/yearly spending views.
- Budget configuration, persistence across refresh and sign-in, and the 80% WARNING and above-budget EXCEEDED states.
- Scenario simulator calculations.
- Smart Savings Assistant suggestions when applicable subscriptions were present.
- Predefined subscription selection and automatic form population.
- Payment Calendar entry for YouTube Premium on 25 December 2026, amount TRY 30.
- Test email delivery to an accessible email address.
- Subscription and budget data remaining available after sign-out and sign-in.
- A second account did not display the first account's Netflix or YouTube Premium subscriptions.
- Desktop login/logout was reported as successfully tested by a team member.

Some checks remain incomplete, including application-restart persistence and scheduled reminder delivery. The team later clarified two earlier findings and reported fixes in PR #150: Android Chrome notifications now use a service worker, with an immediate test-notification control, and trial subscriptions now display the first paid charge date. PR #150 is awaiting review; these changes should be revalidated after review/merge. The forecast and reminder-timing observations described below were also clarified by the team.

## 4. Validation Results

| Requirement | Feature | Result |
|---|---|---|
| US-07 | Categories and category chart | PASS |
| US-08 | Free-trial tracking | PARTIAL (fix reported; PR #150 awaiting review) |
| US-09 | Payment calendar and reminders | PARTIAL (notification fix reported; PR #150 awaiting review) |
| US-10 | Twelve-month forecast | PASS for the observed zero-total case; broader coverage still requires validation |
| US-11 | Monthly budget and warnings | PASS |
| US-12 | Scenario simulator | PASS |
| US-13 | Smart savings assistant | PASS |
| US-14 | One-click subscription addition | PASS |
| S3-DB-01 | Persistent database | PARTIAL |
| S3-DB-02 | User data ownership | PASS |
| S3-AUTH-01 | Registration and sign-in | PARTIAL |

### 4.1 US-07 – Subscription Categories and Category Chart

**Result: PASS**

- Netflix was displayed under the Video & TV category.
- The Dashboard displayed a category-based spending chart.
- At the time of observation, Video & TV represented TRY 500.00 and 100% of the monthly subscription total.
- Monthly and yearly spending views were available. The observed values were TRY 500/month and TRY 6,000/year.

### 4.2 US-08 – Free-Trial Tracking

**Result: PARTIAL (follow-up fix reported; PR #150 awaiting review)**

A YouTube Premium subscription was created with the free-trial option enabled.

Observed information while the trial flag was enabled:
- Subscription status: Active
- Price: TRY 0.00/month
- Trial indicator: 18 days left
- Renewal date shown on the subscription card: 25 December 2026
- Trial end date shown in the edit form: 31 December 2026

**Issue identified:** The displayed renewal date preceded the displayed trial end date. The difference should be investigated.

The user subsequently removed the free-trial flag and updated the subscription price to TRY 30/month. The subscription card then displayed the active subscription at TRY 30/month without the trial label. This verifies that the trial flag and price can be edited, but it does not verify the dedicated free-trial cancellation workflow or the required avoided-charge message.

The team subsequently reported that the subscription card was changed to display **“First charge”** using the first paid payment date from the forecast, rather than a renewal date that falls within the free-trial period. The example shared by the team displayed 25 January as the first paid charge. This change is included in PR #150 and is awaiting review; it has not yet been independently revalidated in this report.

The dedicated free-trial cancellation workflow and required avoided-charge message remain **NOT VERIFIED**.

### 4.3 US-09 – Payment Calendar and Reminders

**Result: PARTIAL (notification fix reported; PR #150 awaiting review)**

- The Payment Calendar opened and supported month navigation.
- The calendar displayed a payment entry for YouTube Premium on 25 December 2026.
- The displayed payment amount was TRY 30.00.
- The December 2026 calendar showed one payment and a monthly total of TRY 30.00.
- A test email was successfully received at an accessible email address.
- Browser notification permission was enabled and saved during the original validation.
- The original attempt did not produce a browser notification on Android Chrome.
- In a follow-up team update, the developer reported that Android Chrome notification delivery was corrected to use a service worker and that a **“Send test notification”** button was added to the Reminders dialog. These changes are included in PR #150, which is awaiting review. They require revalidation after review/merge.

**Outstanding checks:**
- Actual scheduled email reminder delivery on the selected 1-, 3-, or 7-day schedule was not verified. The team reported that planned email reminders are affected by the Render free plan; a team decision is pending.
- The immediate test-notification control and Android Chrome notification behavior have not yet been independently re-tested after the reported fix.
- The twelve-month overview displayed December 2026 through November 2027; December 2027 was outside that overview.

### 4.4 US-10 – Twelve-Month Forecast

**Result: PASS for the observed zero-total case; broader coverage still requires validation**

The Dashboard displayed a twelve-month forecast total of TRY 0.00 during the test.

At the time, Netflix was active at TRY 500/month and its next renewal date was displayed as 13 December 2027. That date was outside the displayed forecast period of December 2026 through November 2027.

The team subsequently confirmed that this zero forecast was expected for the observed data: Netflix's next renewal date was 13 December 2027, which falls outside the displayed twelve-month period (December 2026 through November 2027). Therefore, the TRY 0.00 result in this specific test is not a confirmed calculation defect. Broader forecast behavior across different renewal dates and billing cycles should still be validated.

### 4.5 US-11 – Monthly Budget Limit and Warning

**Result: PASS**

The monthly budget was configured and restored to TRY 800 after threshold testing.

Observed checks:
- Budget TRY 800; monthly spending TRY 500; remaining budget TRY 300; usage 63%.
- Budget TRY 625; monthly spending TRY 500; usage 80%; the application displayed a WARNING message.
- Budget TRY 400; monthly spending TRY 500; usage 125%; the application displayed an exceeded-budget warning.
- The budget was restored to TRY 800 after testing.
- The budget remained available after page refresh and after signing out and signing in again.

The 80% WARNING and above-budget EXCEEDED states were both manually verified.

### 4.6 US-12 – Scenario Simulator

**Result: PASS**

Netflix was selected in the scenario simulator.

Observed simulation values:
- Current monthly expense: TRY 666.00
- Simulated monthly expense: TRY 0.00
- Estimated monthly savings: TRY 666.00
- Estimated annual savings: TRY 7,992.00

The result was presented as a simulation. The actual subscription was not cancelled through the simulator.

### 4.7 US-13 – Smart Savings Assistant

**Result: PASS**

The Savings Assistant section was visible on the Dashboard.

Initially, no suggestions were displayed. After two active subscriptions were available, suggestions appeared, including:
- A suggestion identifying Netflix's share of the monthly subscription total.
- A same-category suggestion identifying Netflix and YouTube Premium under Video & TV.

The suggestions included explanations. No automatic subscription cancellation or modification was observed.

### 4.8 US-14 – One-Click Subscription Addition

**Result: PASS**

The predefined subscription catalog was available and included Netflix, YouTube Premium, Disney+, Amazon Prime, BluTV, Exxen, Gain, and TOD.

Selecting Disney+ automatically populated the service name, category, currency, and billing cycle. Price and renewal date remained fields for manual entry, consistent with the SRS.

### 4.9 S3-DB-01 – Persistent Database

**Result: PARTIAL**

The following data remained available after page refresh and after signing out and signing in again:
- Netflix subscription
- YouTube Premium subscription
- Monthly budget

This verifies persistence across refresh and authentication sessions during the test. Persistence after an application/server restart was not independently verified.

### 4.10 S3-DB-02 – User Data Ownership

**Result: PASS**

A second account was created and used for a separate sign-in session.

The second account did not display the first account's Netflix or YouTube Premium subscriptions. This supports the expected user-level data separation in the tested application flow.

### 4.11 S3-AUTH-01 – Registration and Sign-In

**Result: PARTIAL**

- Sign-in and sign-out were successfully exercised on the mobile device.
- After signing in again, the original account's Netflix and YouTube Premium subscriptions remained visible.
- A team member additionally confirmed successful desktop login/logout behavior.

Registration edge cases, authentication failure handling, and broader security testing were not performed as part of this manual validation.

## 5. Additional Observations and Issues

### 5.1 Free-Trial Date Display – Follow-Up Fix Reported

During the original validation, the YouTube Premium subscription card displayed a renewal date of 25 December 2026, while the edit form displayed a trial end date of 31 December 2026. The team later reported that the card was updated to show **“First charge”** using the first paid payment date from the forecast (the example shared showed 25 January), rather than a date within the trial period. The change is included in PR #150 and is awaiting review. The updated behavior still requires independent verification after review/merge.

### 5.2 Subscription Visibility After Pause Action

During an earlier manual test, clicking Pause on Netflix produced a "Subscription not found" error, and the subscription temporarily disappeared from the list and Dashboard. After subsequent application reloads and retrying the connection, Netflix appeared again.

The underlying cause was not established. This should be investigated as a potential subscription visibility or data-consistency issue. The behavior was reported in GitHub Issue #60.

### 5.3 Forecast and Calendar Coverage

The twelve-month overview displayed December 2026 through November 2027, while the Netflix renewal date was displayed as 13 December 2027. The team confirmed that the TRY 0.00 forecast for this test was expected because the next Netflix renewal falls outside the forecast window. Further testing is still required for other renewal dates and billing cycles, and to confirm expected calendar behavior for payments outside the visible twelve-month overview.

### 5.4 Browser Notification Display – Follow-Up Fix Reported

Browser notification permission was enabled and saved during the original validation, but no notification appeared on Android Chrome. The team later reported that this was an Android Chrome implementation issue and that notification delivery was corrected to use a service worker. A **“Send test notification”** button was also added to the Reminders dialog so the behavior can be tested immediately without waiting for a scheduled reminder. These changes are included in PR #150, which is awaiting review. The fix and test control have not yet been independently revalidated.

## 6. Outstanding Validation

The following checks remain open:

1. Verify data persistence after an application/server restart. The team reported that data loss after a restart is related to the Render free plan; a team decision is pending.
2. Verify actual scheduled email reminder delivery on the configured schedule. The team reported that planned email reminders are affected by the Render free plan; a team decision is pending.
3. Re-test the first-paid-charge date display for free-trial subscriptions after PR #150 is reviewed and merged.
4. Verify the dedicated free-trial cancellation flow and the required avoided-charge message.
5. Re-test Android Chrome notification delivery and the immediate test-notification button after PR #150 is reviewed and merged.
6. Further validate forecast calculations for different renewal dates and billing cycles.
7. Confirm expected calendar behavior for payments outside the displayed twelve-month overview.
8. Track the team decision on the Render deployment limitations and agree on the intended persistence and scheduled-email validation environment.

These items are not all confirmed defects. Items marked as outstanding require further evidence before a pass/fail conclusion can be made.

## 7. Overall Assessment

The deployed MVP demonstrated substantial implementation of the Sprint 3 requirements. The category chart, budget configuration and thresholds, scenario simulator, savings suggestions, predefined subscription selection, payment calendar entry, sign-in/session data retention, and tested user data separation were successfully observed.

The main areas requiring further review are the independent verification of the reported PR #150 fixes, scheduled reminder delivery, application-restart persistence, the dedicated free-trial cancellation flow, and broader forecast/calendar coverage. The observed zero forecast for a renewal date outside the forecast window was clarified by the team as expected behavior.

This report records the behavior observed during Product Owner manual validation and documented team confirmation. It is not a full technical, security, or regression test.

## 8. Conclusion

The MVP has demonstrated the principal Sprint 3 capabilities in the tested environment. Follow-up team feedback clarified that the observed zero forecast was expected for a renewal date outside the twelve-month window. The team also reported fixes for Android Chrome notifications and free-trial first-charge date display in PR #150; that pull request is awaiting review and the changes require independent revalidation after merge.

Application-restart persistence and scheduled email reminders remain subject to a team decision because of reported Render free-plan limitations. The dedicated free-trial cancellation flow and broader regression checks also remain open. These items should be addressed or explicitly accepted by the team before final Sprint 3 acceptance.

**Prepared by:** Product Owner – Team 5  
**Document:** MVP Validation Report  
**Status:** Submitted for Team Review
