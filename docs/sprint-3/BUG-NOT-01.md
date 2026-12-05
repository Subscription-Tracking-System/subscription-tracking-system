# GitHub issue draft

**Title** · Reminders dialog remains `aria-busy` after notification settings fail to load

**Severity** · Medium, accessibility

**Related work** · [#69 reminders](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69) · [#84 frontend QA](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/84)

## Environment

Implementation `653a5cdfbd26045b11bec85e45a85551fc4c6dd5`, production frontend served by the local Express API, isolated SQLite database, Windows 11, Google Chrome 158.0.8127.37 (headless), Playwright 1.65.2, viewport 1366 × 768. [Environment record](evidence/frontend-qa/environment.json)

## Steps to reproduce

1. Sign in and wait for the dashboard to finish loading.
2. Block the next `GET /notifications/settings` in browser DevTools or abort it with Playwright request interception.
3. Open **Notifications** and wait for the connection error alert.
4. Inspect the dialog's `aria-busy` attribute and the **Save** button.
5. Remove the request block, close the dialog with **Cancel**, then reopen it.

## Expected result

The error is displayed and the busy state clears once the failed request finishes. **Save** remains disabled until settings are available.

## Original result · Fail

Chrome displayed “Could not reach the server. Check your connection and try again.” and **Save** was disabled. The dialog still reported `aria-busy="true"`. After interception was removed and the dialog was reopened, the request succeeded and `aria-busy` became `"false"`.

The stale busy state misrepresents the request status to assistive technology. Screen-reader announcements were not tested.

## Evidence

- [Chrome screenshot after the intercepted GET fails](evidence/frontend-qa/BUG-NOT-01-load-error.png)
- [Chrome screenshot after reopening without interception](evidence/frontend-qa/BUG-NOT-01-reopened.png)
- [Recorded DOM values and intercepted HTTP method](evidence/frontend-qa/regression-results.json)
- [Dialog source](../../src/frontend/src/components/NotificationsDialog.tsx) · The render derives busy state from `!saved || busy`. A failed initial GET sets the error while `saved` remains unset.
- [FE-NOT-03](../../src/frontend/src/components/notifications.test.tsx) · The component test verifies the error and reopen recovery using mocked fetch. The failing DOM attribute was recorded in the separate Chrome interception run.

## Post-fix verification · Pass

On 2026-12-05, Chrome 158.0.8127.108 and Playwright 1.65.2 verified [PR #98](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/98) on the production build of [develop at `1b2e02a8896a7abf6e238cc3b40e5966297c0a09`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/1b2e02a8896a7abf6e238cc3b40e5966297c0a09) with the local Express API, temporary SQLite and a synthetic account.

- With `GET /notifications/settings` intercepted and aborted, the connection error was visible, `aria-busy="false"` and Save remained disabled.
- After restoring the request and reopening the dialog, settings loaded with HTTP 200, the error cleared and Save became enabled.

[Post-fix browser JSON](evidence/frontend-qa/BUG-NOT-01-post-fix/browser-results.json) · [Error state](evidence/frontend-qa/BUG-NOT-01-post-fix/settings-load-error.png) · [Recovered state](evidence/frontend-qa/BUG-NOT-01-post-fix/settings-recovered.png)
