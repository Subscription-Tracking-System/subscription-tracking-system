# [Bug] Changing the base currency dismisses Undo after cancelling or pausing a subscription

**Proposed priority** P2. The currency selector removes the immediate recovery action for a status change.

**Environment** Windows, installed Chrome 158.0.8127.108, 1366 × 768, EN/TR. Clean production builds of [develop `10d32a3`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/10d32a3) and [PR #135 `1e15a06`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/135), with a local API and disposable SQLite.

1. Open Subscriptions with an active paid subscription and TRY selected.
2. Click **Mark as cancelled** or **Pause** and wait for **Undo**.
3. While Undo is visible, change TRY to USD using the header.
4. Try to undo the status change before the seven-second window expires.

**Expected** Undo remains usable for the remainder of its original window. Clicking it restores ACTIVE.

**Actual on #135** The currency notice removes Undo in 4/4 EN/TR cases. Undo disappears 114.1–258.5 ms after appearing, or 2.5–5.1 ms after the selector change. The initial PATCH succeeds. The final API GET still returns CANCELLED or PAUSED and no Undo PATCH is sent.

**Controls** All four matching currency-switch cases on develop and all eight no-switch cases retained Undo at about 5.5 seconds. Clicking it returned HTTP 200 and restored ACTIVE.

Related [#102](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/102) and [#113](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/113) cover trial wording and missing Undo from Edit. Here Undo appears first from a status action on a paid subscription and disappears after a currency change. [Currency selector handler](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/1e15a065413d377ca8220ee9b48bf16bf7b8e156/src/frontend/src/App.tsx#L211)

- EN cancellation on #135 [before](1e15a06/en-US-cancelled-switch-before.png) · [after switching](1e15a06/en-US-cancelled-switch-after-switch.png)
- TR pause on #135 [before](1e15a06/tr-TR-paused-switch-before.png) · [after switching](1e15a06/tr-TR-paused-switch-after-switch.png)
- TR pause on develop [Undo survives switching](10d32a3/tr-TR-paused-switch-after-switch.png) · [restored Active](10d32a3/tr-TR-paused-switch-final.png)
- Chrome timestamps and API status [develop JSON](10d32a3/results.json) · [PR JSON](1e15a06/results.json)
