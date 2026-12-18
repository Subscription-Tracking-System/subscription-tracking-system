# Jury Product Demo Script – Subscription Tracking System

**Presenter:** Berrin Şule Güneş – Product Owner, Team 5  
**Purpose:** Demonstrate the final MVP workflow in a controlled, repeatable sequence.  
**Status:** Demo draft updated 18 December 2026 – script flow is prepared; no end-to-end PO rehearsal is claimed. Exact UI labels, release SHA, Docker ports, persistence and email path must be checked on the final build.

## 1. Pre-demo checklist

- Confirm the release-candidate commit SHA and that the live URL is reachable.
- Open the app in a clean browser profile or use a dedicated synthetic demo account.
- Prepare a demo email inbox that the team controls. Do not use a personal or real customer account.
- Use non-sensitive sample data only.
- Confirm the app's timezone, currency, language, and notification permission.
- Keep the local Docker fallback ready on the same release-candidate commit.
- If the jury expects a real email reset link, confirm SMTP delivery before the session. If the environment logs reset links instead, explain that the local demo uses the configured development mail catcher/log and do not present it as production email delivery.

## 2. Main demo – exact click path

### Step 1 – Register / Login

1. Open the live application URL.
2. On the Sign in screen, select **Create account**.
3. Enter the prepared demo email and a valid password.
4. Select **Create account / Register**.
5. Confirm that the authenticated dashboard/workspace opens.
6. If the demo account already exists, use **Sign in** and enter its credentials instead.

**Say:** “Each user has an individual account. Subscription and reminder data are scoped to the authenticated user.”

**Show:** Successful authentication and the empty or prepared demo workspace.

### Step 2 – Add a subscription

1. Select **Add subscription**.
2. Choose a predefined service (for example, Netflix) if the catalog is available.
3. Confirm the populated service name/category/currency/billing cycle.
4. Enter the demo price and next renewal date.
5. Save the subscription.
6. Confirm that the new subscription appears in the subscription list.

**Say:** “The catalog speeds up entry, while the user reviews the details and enters the price and renewal date before saving.”

**Show:** Saved subscription row and its category, billing cycle, price, and next date.

### Step 3 – Dashboard / Forecast

1. Open **Dashboard** (or return to the dashboard view).
2. Point out monthly equivalent spending, active subscription count, and category breakdown.
3. Open **Forecast**.
4. Point out the monthly forecast horizon and the upcoming payment estimates.

**Say:** “The dashboard summarizes current recurring commitments. The forecast estimates future subscription costs based on the saved billing schedules; it is not a bank transaction.”

**Show:** Dashboard totals, category chart, and forecast.

### Step 4 – Budget

1. Open **Budget** or the budget control in the dashboard.
2. Enter a demo monthly budget.
3. Save it.
4. Show the current spending, remaining amount, usage percentage, and warning/exceeded state as applicable.

**Say:** “The budget compares the monthly subscription total with a user-defined limit. The warning threshold begins at 80%; spending above the limit is shown as exceeded.”

**Show:** Budget amount and calculated status. If the prepared demo data does not reach a threshold, explain the threshold rather than changing production data unexpectedly.

### Step 5 – Calendar

1. Open **Calendar / Payment Calendar**.
2. Navigate to the month containing the demo subscription's next payment.
3. Select or point to the payment entry.
4. Show its subscription name, due date, and amount.

**Say:** “The calendar presents upcoming payments using the same schedule used by the forecast.”

**Show:** At least one visible payment entry. Ensure the demo subscription date falls inside the displayed month.

### Step 6 – Notifications

1. Open the **Reminders** dialog from the bell/reminder control.
2. Show the reminder email field and the 1-, 3-, and 7-day reminder choices.
3. Show the browser notification permission control.
4. Select **Send a test notification**.
5. Confirm the success/failure feedback in the dialog and, if permitted, the browser notification itself.
6. If time permits, show the configured email test using the team's controlled inbox or local Mailpit.

**Say:** “The test notification is an immediate diagnostic. Scheduled reminders are separate and are sent according to the configured reminder schedule.”

**Show:** Permission state, test action, and honest delivery feedback. Do not claim scheduled delivery was demonstrated merely because the immediate test notification appeared.

### Step 7 – Password reset

1. Sign out of the demo account.
2. On **Sign in**, select **Forgot password?**.
3. Enter the demo account email and submit the request.
4. Open the reset email in the controlled inbox (or the configured local Mailpit/log in the local demo environment).
5. Follow the reset link.
6. Enter and confirm a new valid password.
7. Submit the reset form.
8. Sign in using the new password.
9. If the prepared QA account permits it, verify that the old password is rejected.

**Say:** “The reset flow uses a time-limited, single-use link. The request response does not reveal whether an account exists.”

**Show:** Reset request, reset form, successful completion, and sign-in with the new password. Never expose the reset token on the projector or in screenshots.

## 3. Live Render asleep / unavailable – Docker fallback

Use this fallback if the Render URL is asleep, takes too long to wake, or is unavailable.

1. Tell the jury: “The hosted free service may sleep after inactivity. We will continue with the same release candidate in the local Docker environment.”
2. On the demo laptop, open the repository at the agreed release-candidate commit.
3. Confirm Docker Desktop / Docker Engine is running.
4. From the repository root, start the app using the team's checked-in Compose configuration:

   ```bash
   docker compose up --build
   ```

5. Wait for the app and database/mail-catcher services to report healthy/ready in the terminal.
6. Open the local app URL specified by the Compose configuration (commonly `http://localhost:8000`; verify the actual port mapping before the session).
7. Use the synthetic local demo account and repeat the relevant workflow from Step 1.
8. If password-reset email is routed to Mailpit, open the Mailpit URL configured by Compose (the reminders documentation describes `http://localhost:8025` as the example UI; verify the actual mapping).
9. Do not mix live Render credentials or data with local Docker data.

**Important:** Do not assume the Compose file, port mapping, health check, database volume, or Mailpit service is available until the team verifies it on the exact release-candidate commit. If Docker cannot start, use pre-recorded screenshots/video only as a clearly labelled backup; do not describe them as a live test.

## 4. Known limitations to disclose if asked

- Render Free may sleep after inactivity. Allow wake-up time or switch to local Docker.
- Data persistence on Render depends on durable database/storage configuration. Do not promise persistence across redeploy/restart unless the final deployment's persistent storage has been verified.
- Physical Android notification delivery is optional for this demo. Desktop browser/mobile emulation is not proof of delivery on a physical Android device.
- Browser notifications depend on browser permission, service-worker support, and operating-system settings.
- Email and scheduled reminder delivery depend on the configured SMTP and scheduler services.
- Forecast and savings simulation outputs are estimates, not actual payments or cancellations.
- Any Sprint 4 defect that remains open must be disclosed as unresolved; do not describe #155, #156, #160, or #161 as fixed until GitHub closure and release-candidate retest evidence are confirmed.

## 5. Final rehearsal sign-off

| Check | Owner | Status |
|---|---|---|
| Release-candidate SHA recorded | Engineering | Pending |
| Live URL opened successfully | Mona / PO | Pending |
| Docker Compose fallback started from clean checkout | Mona / Engineering | Pending |
| Register/login and subscription creation rehearsed | PO | Pending |
| Dashboard/forecast, budget and calendar rehearsed | PO | Pending |
| Notification test and SMTP path checked | Engineering / PO | Pending |
| Password-reset email and new-password login rehearsed | Engineering / PO | Pending |
| #155, #156, #160, #161 fix PRs merged and QA approvals recorded; linked issue closure and final-candidate retest | Engineering / QA | Partially evidenced – final release verification pending |
| Final MVP Validation Report updated to match this build | PO | Draft addendum prepared; final release SHA pending |

**Prepared by:** Berrin Şule Güneş – Product Owner  
**Document status:** Draft – rehearsal and engineering verification required. The team-reported 277/277 frontend tests, 57/57 Chromium E2E, 348/348 backend tests, coverage and accessibility results are candidate evidence only; repeat or link them against the exact integrated release SHA before claiming final acceptance.


## Accessibility evidence note — 18 December 2026

The current E2E draft report records zero detected axe violations in 48 targeted scans, but 152 axe node observations remain classified as incomplete/inconclusive. Separate pixel-sampling checks passed for the sampled Quick Start and Reminders success text; these do not convert the incomplete axe observations into passes. Physical Android is not verified. Do not state that accessibility is fully accepted until the incomplete observations are resolved or justified and the final integrated candidate is checked.
