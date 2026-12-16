# Final Submission Checklist – Product Owner

**Project:** Subscription Tracking System – Team 5  
**Owner:** Berrin Şule Güneş – Product Owner  
**Updated:** 16 December 2026  
**Status:** Working checklist – final sign-off is blocked by outstanding engineering and QA evidence.

This checklist is the Product Owner's release gate. A checkbox may be marked complete only when the linked GitHub evidence, final-candidate commit, or recorded test result exists.

## 1. Scope and documentation

- [x] Sprint 4 finalization requirements and acceptance gates recorded in `docs/sprint-3/SRS.md`.
- [x] Product backlog aligned with final MVP scope in `docs/sprint-3/PRODUCT-BACKLOG.md`.
- [x] Sprint 4 status addendum added to `docs/sprint-3/MVP-Validation-Report.md` in PR #172.
- [x] Jury demo click path and Render-asleep Docker fallback drafted in `docs/sprint-4/Jury-Product-Demo-Script.md`.
- [x] PR #172 received an approval review from `eceKocakk`; latest head CI passed. Merge remains a repository/team action.
- [ ] Final release-candidate commit SHA recorded consistently in the validation report and demo sign-off.

## 2. Engineering defect closure

The following issues were OPEN at the 16 December 2026 GitHub status check. Do not mark them complete without a merged fix and QA retest.

| Issue | Required evidence | Status |
|---|---|---|
| #155 | Async notification failure shows failure feedback, not success; regression test passes | FIX PR #173 OPEN; QA/device retest pending |
| #156 | Dismissed permission prompt remains distinguishable from denied; retry behavior tested | FIX PR #174 OPEN; QA retest pending |
| #160 | Concurrent tabs cannot create duplicate reminder requests; regression test passes | FIX PR #175 OPEN; physical Android check pending |
| #161 | Final success-state text contrast is at least 4.5:1; accessibility retest recorded | FIX PR #176 OPEN; independent QA retest pending |

- [ ] Parent tracking issue #163 closed after all four defects are independently verified.
- [ ] Frontend coverage is at least 50% and reported (95% remains the stated target).
- [ ] axe-core reports zero violations on the affected screens.

## 3. Formal QA evidence

- [ ] Integration report delivered at `docs/final/integration-test-report.md` and linked from #166.
- [ ] Integration report records final-candidate SHA, environment, commands, test totals, pass/fail results, coverage, and limitations.
- [ ] E2E report delivered at `docs/final/e2e-test-report.md` and linked from #167.
- [ ] E2E report records browser/device matrix, screenshots or logs, regression results, frontend coverage, and accessibility results.
- [ ] Auth, password reset, subscriptions, reminders/notifications, migrations, and persistence are covered by the final-candidate test evidence.

## 4. Product Owner release validation

- [ ] Registration, login, logout, and account isolation verified.
- [ ] Add, view, edit, and delete subscription workflows verified.
- [ ] Dashboard totals, category breakdown, and forecast verified.
- [ ] Budget values and WARNING/EXCEEDED behavior verified.
- [ ] Payment calendar verified against a known upcoming payment.
- [ ] Notification permission states and immediate test-notification success/failure feedback verified.
- [ ] Password-reset request, controlled email/link, successful reset, new-password login, old-password rejection, and invalid/expired token behavior verified.
- [ ] Test environment, browser, synthetic account, observed results, and evidence recorded for each workflow.

## 5. Demo readiness

- [ ] Live Render URL tested; wake-up behavior and availability recorded.
- [ ] Docker Compose fallback started from a clean checkout at the same release-candidate SHA.
- [ ] Actual local app and Mailpit ports verified; do not assume example ports.
- [ ] Demo account and sample data prepared without personal or customer information.
- [ ] Main demo click path rehearsed end-to-end.
- [ ] Password-reset email path rehearsed in the chosen environment.
- [ ] Remaining known limitations and any unresolved defect prepared for transparent disclosure.

## 6. Final sign-off rule

The final report may be marked **PASS** only when the required final-candidate workflows pass and all mandatory QA evidence is attached. If any required defect remains open or a test is unavailable, record **PASS WITH OBSERVATIONS** or **NOT READY**, list the exact gap, and do not imply that the release gate has passed.

**Current decision:** NOT READY FOR FINAL SIGN-OFF – documentation is prepared, but defect closure, formal QA reports, final-candidate manual validation, and demo rehearsal remain outstanding.


## 7. CI findings recorded on 16 December 2026

The earlier PR #172 head commit `6b6415dc63a7e90d262e438e3ea25c749e6a983f` triggered E2E smoke run #74, which passed **55/57 checks**. After the checklist update at commit `b9b549c8bd63985723b7e06ced245b1affc366d3`, a fresh CI set completed successfully: E2E smoke run **#75**, Contract CI **#349**, and App CI **#155**. The E2E job's build, app startup, smoke-test, and artifact-upload steps all completed successfully. This confirms the current PR head's smoke run is green; it does not by itself replace the formal QA reports or prove physical-device behavior.

- **US-03 monthly total:** the test expected `TRY 899.50` using an assumed USD/TRY rate of 50; the observed total was `TRY 799.50`. This is not yet classified as a product defect or a stale test assumption. The team must make the exchange-rate fixture deterministic for CI or document and approve the correct expected value/source.
- **US-03 active count:** the assertion expecting 2 failed in run #74. The architecture reviewer noted that the missing `TRY 100.00` annual-subscription contribution also explains an active count of 1, and that the test waits a fixed interval; a timing issue is plausible but has not been conclusively proven. Run #75 now passes, so retain run #74 as historical evidence rather than treating it as a current CI failure.
- **Dependency audit:** the same CI run reported 10 frontend dependency vulnerabilities (6 moderate, 1 high, 3 critical) and 11 backend dependency vulnerabilities (6 moderate, 1 high, 4 critical). These are audit findings, not proof that the application is exploitable. Engineering must review the affected packages, identify reachable production dependencies, and document remediation or a justified exception.

Evidence: [E2E smoke run #74](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/49875018807) (historical failure), [E2E smoke run #75](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/49881465603) (success), [Contract CI #349](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/49881465556), and [App CI #155](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/49881465560). PR #172 was approved by `eceKocakk` with a non-blocking architecture review.

- [x] E2E smoke rerun #75 is green on the current PR head; Contract CI #349 and App CI #155 are also green.
- [ ] Run #74's US-03 timing/root-cause explanation is documented; run #75 passing is recorded, but the underlying timing hypothesis remains unproven.
- [ ] Dependency audit findings are reviewed and remediation/exception decisions recorded.
