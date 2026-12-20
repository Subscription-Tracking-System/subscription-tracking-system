# S4-M01 · Physical Android · LOCAL-USB · 20 December 2026

**Local device delivery and tap verified. Deployed acceptance remains open.** Redmi 13C (23106RN0DA), Android 15, Chrome 158.0.8127.107, Turkish, synthetic session. [UTC observations](device.json) · [Reminders screenshot with masked email](denied.png).

Android Chrome accessed http://localhost:9184 through USB reverse forwarding. The local server returned HTTP 200 for health. All ten files checked against the [98093f3 build](../dec20/assets.json) matched by SHA-256. The application source tree matches develop 8c75825. No staging or production test is represented.

## Initial diagnosis before permission recovery

| Observation | Result |
|---|---|
| Android Chrome notification permission | Android POST_NOTIFICATIONS granted |
| Origin permission | Notification.permission and the Permissions API both reported denied |
| Context and worker | Secure context, /sw.js active and controlling the page, root scope |
| Application | Signed in. Browser checkbox disabled and unchecked. Blocked guidance visible. No test-notification button. |
| Diagnostics | No page or console errors observed during attached sampling. No historical console claim. |

The [dialog](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/98093f347c820b0c231f297715200a120cc7fc19/src/frontend/src/components/NotificationsDialog.tsx) disables the control when permission is denied or unsupported. The observed denial explains this state. No application defect was established. Android rejected ADB input injection. No permission override was used.

## Physical follow-up · 20 December

[Timestamped results](delivery.json) · [Enabled checkbox](02-enabled.png) · [Test response](03-test.png). Trace timestamps are UTC. Android event strings use phone local time (UTC+3). Device screenshots show the app with email masked. OS evidence comes from Android notification records and event logs.

The installed Subscriptions WebAPK had its own Android notification permission disabled. After the owner enabled it, the ordinary tab still reported denied on reload. Launching the installed app refreshed the permission to granted in both contexts. The checkbox could be selected, saved and reopened checked. The initial denial was consistent with the UI. No application defect confirmed.

| Scenario | Physical LOCAL-USB result |
|---|---|
| Test notification | PASS. Chrome reported sts-test through the active worker. Android recorded a Subscriptions notification at importance 3 and notification_visibility events. No sound or heads-up claim. |
| Tap | PASS for returning to the app. At 18:48:47.845 Android logged notification_clicked for sts-test. Chrome handled the intent and resumed SameTaskWebApkActivity at 18:48:48.000. Cancellation followed at 18:48:48.243. No particular deep link was required or asserted. |
| Two tabs | PASS in the observed run. Two Chrome tabs reloaded against tomorrow’s SUB-8091. One worker request and one OS record. A second paired reload added no request. |
| Switch | PASS in the observed run. With both tabs signed in to A, signing out and logging in to synthetic B generated one SUB-8092 request from the second tab. A's earlier notification remained in the tray. Restoring A's original session added no request. This was a session restore, not a second password login. |
| Retry | PASS for controlled rejection followed by real delivery. A temporary test tab rejected SUB-8093 once before native submission. No local mark or matching OS entry appeared. A fresh tab invoked the native worker once and Android posted the reminder. Reload added no request. No spontaneous Android failure claimed. |

For reminder counts a temporary in-page observer logged each matching showNotification call and passed it through unchanged, except the single explicitly controlled rejection. Counts are cumulative within each scenario. Two copies of a tag inside one OS record are fields of one record. These samples do not establish absence of all future duplicates. The test used local API fixtures with Chrome UI sessions. The first setup request lacked the application's locale header and returned 400. The corrected fixture succeeded. An initial registration automation click was intercepted, so B was seeded through the local API and signed in through the UI. Neither setup attempt is counted as a passing scenario.

The original session was restored. The two temporary A records were deleted (204 each). The second account and its fixture remain in the disposable local database until teardown. Test notifications were cleared. Both pages were free of the observer at final inspection and the notification preference stayed enabled. No production changes or public deployment. HTTPS staging, production acceptance and external email verification remain separate.
