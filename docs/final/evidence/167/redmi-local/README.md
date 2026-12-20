# S4-M01 · Physical Android · LOCAL-USB · 20 December 2026

**Partial. Actual notification delivery remains unverified.** Redmi 13C (23106RN0DA), Android 15, Chrome 158.0.8127.107, Turkish, synthetic session. [UTC observations](device.json) · [Reminders screenshot with masked email](denied.png).

Android Chrome accessed http://localhost:9184 through USB reverse forwarding. The local server returned HTTP 200 for health. All ten files checked against the [98093f3 build](../dec20/assets.json) matched by SHA-256. The application source tree matches develop 8c75825. No staging or production test is represented.

| Observation | Result |
|---|---|
| Android Chrome notification permission | Android POST_NOTIFICATIONS granted |
| Origin permission | Notification.permission and the Permissions API both reported denied |
| Context and worker | Secure context, /sw.js active and controlling the page, root scope |
| Application | Signed in. Browser checkbox disabled and unchecked. Blocked guidance visible. No test-notification button. |
| Diagnostics | No page or console errors observed during attached sampling. No historical console claim. |

The [dialog](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/98093f347c820b0c231f297715200a120cc7fc19/src/frontend/src/components/NotificationsDialog.tsx) disables the control when permission is denied or unsupported. The observed denial explains this state. No application defect was established. Android rejected ADB input injection. No permission override was used.

The phone owner must grant the origin permission in Chrome and reopen the dialog. Actual system delivery, tap-to-focus, same-account multi-tab deduplication, account switching and retry remain NOT VERIFIED on this device. Prior desktop checks do not establish Android results.
