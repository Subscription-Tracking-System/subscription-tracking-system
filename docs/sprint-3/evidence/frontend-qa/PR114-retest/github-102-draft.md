### Independent frontend retest — PR #114, `477ef13`

**Pass on the PR candidate.** In installed Chrome 158.0.8127.108, I opened an active, uncharged trial from Subscriptions and used **Detail → Edit → Status: Cancelled → Save** in EN and TR. The update persisted `CANCELLED`.

- **SRS message:** The status message showed the avoided next charge in the subscription’s original currency (€12.34 in EN and €12,34 in TR), matching the next forecast payment.
- **Undo:** The button was outside `role=status`. Undo sent a status-only change and restored `ACTIVE`. The subscription name edited in the same save remained persisted.
- **Regression:** List cancellation passed in both languages. Paid subscriptions could be cancelled and restored from both routes without trial wording. The simulator showed the avoided 80 TRY trial charge and counted only the 100 TRY paid saving in the mixed scenario.

With all 47 previous QA cases retained, the frontend test and coverage suites passed 198/198; the production build passed. The prior edit-route failure was reproduced on `a464e3a`; this result applies to the open [PR #114](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/114).

Evidence saved in the local QA delivery at `docs/sprint-3/evidence/frontend-qa/PR114-retest/` (browser JSON and EN/TR screenshots).
