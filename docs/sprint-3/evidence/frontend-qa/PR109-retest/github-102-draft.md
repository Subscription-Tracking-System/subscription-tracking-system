### Independent frontend retest on develop `a464e3a`

**Fail overall. List cancellation passed in EN and TR.** The avoided future charge matched the next payment in the original currency (€12.34 / €12,34). The request persisted CANCELLED. Undo sat outside the status region and restored ACTIVE. The paid control showed no trial wording. The simulator still showed the avoided 80 TRY trial charge and counted only the 100 TRY paid saving in the mixed scenario.

**The detail-panel route still fails in EN and TR.** Open the trial from Subscriptions, select Edit, set Status to Cancelled and save. The panel has no direct cancellation action. The request persists CANCELLED, but the UI only displays the generic subscription update message and offers no Undo.

Chrome 158.0.8127.108, production build, loopback and temporary SQLite. Screenshots and JSON are saved in the PR109-retest QA evidence. [Merged PR #109](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/109)
