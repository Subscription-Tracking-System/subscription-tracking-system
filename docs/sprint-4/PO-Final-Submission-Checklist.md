# Final Submission Checklist – Product Owner

**Project:** Subscription Tracking System – Team 5  
**Owner:** Berrin Şule Güneş – Product Owner  
**Updated:** 18 December 2026 (team update incorporated)  
**Status:** Working checklist – engineering fixes are merged and independently tested in local candidates; final release sign-off remains blocked by QA/report and device/deployment evidence.

This checklist is the Product Owner's release gate. A checkbox may be marked complete only when the linked GitHub evidence, final-candidate commit, or recorded test result exists.

## 1. Scope and documentation

- [x] Sprint 4 finalization requirements and acceptance gates recorded in `docs/sprint-3/SRS.md`.
- [x] Product backlog aligned with final MVP scope in `docs/sprint-3/PRODUCT-BACKLOG.md`.
- [x] Sprint 4 status addendum added to `docs/sprint-3/MVP-Validation-Report.md` in PR #172.
- [x] Jury demo click path and Render-asleep Docker fallback drafted in `docs/sprint-4/Jury-Product-Demo-Script.md`.
- [x] PR #172 approved by `eceKocakk` and merged on 17 December 2026.
- [ ] Final release-candidate commit SHA recorded consistently in the validation report and demo sign-off.

## 2. Engineering defect closure

The following issues were OPEN at the 16 December 2026 GitHub status check. Do not mark them complete without a merged fix and QA retest.

| Issue | Required evidence | Status |
|---|---|---|
| #155 | Async notification failure shows failure feedback, not success; regression test passes | PR #173 MERGED; independent QA PASS; linked issue still open pending release verification |
| #156 | Dismissed permission prompt remains distinguishable from denied; retry behavior tested | PR #174 MERGED; independent QA PASS; linked issue still open pending release verification |
| #160 | Concurrent tabs cannot create duplicate reminder requests; regression QA PASS; PR #175 MERGED; physical Android check pending |
| #161 | Final success-state text contrast is at least 4.5:1; accessibility retest recorded | PR #176 MERGED; independent pixel QA PASS (min 4.768:1); axe incomplete observations and physical Android remain open |

- [ ] Parent #163 and linked defect tickets closed after final release-candidate verification; code fixes #173–#176 are merged and independent desktop/emulation QA passed.
- [ ] Frontend coverage is at least 50% and reported (95% remains the stated target).
- [ ] Accessibility gate closed: PRs #185/#186 are merged for new findings #182/#183, but final axe acceptance remains INCOMPLETE because 152 node observations were inconclusive; physical Android is NOT VERIFIED.

## 3. Formal QA evidence

- [ ] Integration report delivered at `docs/final/integration-test-report.md` and linked from #166 (file not found on checked main/report commit).
- [ ] Integration report records final-candidate SHA, environment, commands, test totals, pass/fail results, coverage, and limitations.
- [ ] E2E report draft and selected evidence exist at commit `88d7a0aeb7ef40ccd66ef311b900ccfd32402d88`; update final traceability (PR #173–#176, #185/#186, #189), remove stale status, and merge/link from #167.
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

**Current decision (updated 19 December 2026):** NOT READY FOR FINAL SIGN-OFF – #178 is merged into develop; #188 has independent QA approval and green checks but remains open; #190 and #191 have reviewer approvals and green checks, with non-blocking documentation corrections recorded below. #181 still has a CHANGES_REQUESTED review and requires a fresh human approval plus final main analysis. #180/#184 remain DRAFT pending integrated release-candidate reruns. PRs #194/#195 have green CI but await Pelin's independent QA review. Physical Android, manual screen-reader disposition, live deployment and jury rehearsal remain incomplete.


## 7. CI findings recorded on 16 December 2026

The earlier PR #172 head commit `6b6415dc63a7e90d262e438e3ea25c749e6a983f` triggered E2E smoke run #74, which passed **55/57 checks**. After the checklist update at commit `b9b549c8bd63985723b7e06ced245b1affc366d3`, a fresh CI set completed successfully: E2E smoke run **#75**, Contract CI **#349**, and App CI **#155**. The E2E job's build, app startup, smoke-test, and artifact-upload steps all completed successfully. This confirms the current PR head's smoke run is green; it does not by itself replace the formal QA reports or prove physical-device behavior.

- **US-03 monthly total:** the test expected `TRY 899.50` using an assumed USD/TRY rate of 50; the observed total was `TRY 799.50`. The architecture review confirms the exchange rate is already fixed by FixedRateProvider (USD = 50); do not create a separate exchange-rate remediation. The unresolved point in historical run #74 is why the 1200/12 subscription was absent from the total. The fixed wait interval makes timing a plausible explanation, but the root cause remains unproven; retain run #75 as the passing follow-up and require final-candidate rerun.
- **US-03 active count:** the assertion expecting 2 failed in run #74. The architecture reviewer noted that the missing `TRY 100.00` annual-subscription contribution also explains an active count of 1, and that the test waits a fixed interval; a timing issue is plausible but has not been conclusively proven. Run #75 now passes, so retain run #74 as historical evidence rather than treating it as a current CI failure.
- **Dependency audit:** the same CI run reported 10 frontend dependency vulnerabilities (6 moderate, 1 high, 3 critical) and 11 backend dependency vulnerabilities (6 moderate, 1 high, 4 critical). These are audit findings, not proof that the application is exploitable. Engineering must review the affected packages, identify reachable production dependencies, and document remediation or a justified exception.

Evidence: [E2E smoke run #74](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/49875018807) (historical failure), [E2E smoke run #75](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/49881465603) (success), [Contract CI #349](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/49881465556), and [App CI #155](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/49881465560). PR #172 was approved by `eceKocakk` with a non-blocking architecture review.

- [x] E2E smoke rerun #75 is green on the current PR head; Contract CI #349 and App CI #155 are also green.
- [ ] Run #74's US-03 timing/root-cause explanation is documented; run #75 passing is recorded, but the underlying timing hypothesis remains unproven.
- [ ] Dependency audit findings are reviewed and remediation/exception decisions recorded.


## 8. Updated status — 18 December 2026

### Merged engineering and test changes
- [x] PR #172 merged (PO validation addendum and checklist baseline).
- [x] PRs #173, #174, #175 and #176 merged; independent QA approved each fix. Linked defect issues #155, #156, #160 and #161 remain open pending release-level verification/closure.
- [x] PR #185 merged for Quick Start partial-success contrast finding #182.
- [x] PR #186 merged for invalid dialog semantics finding #183.
- [x] PR #189 merged to replace fixed 450 ms budget-dialog sleep with a bounded wait. Independent QA confirmed 57/57 under normal and injected 900 ms, 1.5 s and 5 s budget response delays.
- [x] The current PO documentation branch passed Contract CI #350, App CI #156 and E2E smoke #76.
- [x] E2E report draft at commit `88d7a0aeb7ef40ccd66ef311b900ccfd32402d88` records the six-fix local candidate: 277/277 frontend tests, 57/57 Chromium smoke, production build pass, statements/lines 97.53%, branches 90.34%, functions 89.10%.

### Remaining release gates
- [ ] Integration report #166: `docs/final/integration-test-report.md` was not found on the checked main branch or the E2E report commit. Require the report, final candidate SHA, commands, test counts, backend coverage and persistence/auth evidence.
- [ ] E2E report #167: current artifact is explicitly a DRAFT and has no release SHA. Update and merge it after final candidate is fixed.
- [ ] Accessibility: PR #185 measured Quick Start saved text at 7.684:1 in the combined local candidate; PR #186 corrected dialog semantics. However axe still has 152 inconclusive node observations in the reported six-PR candidate. Do not call the zero-violation gate complete.
- [ ] Physical Android notification and OS-banner verification; current evidence is desktop Chromium/Pixel emulation only.
- [ ] Confirm dependency-audit findings from run #74 have documented remediation or accepted exceptions.
- [ ] Re-run integration, unit, E2E and accessibility suites on one identified release-candidate SHA after all merges.
- [ ] Perform live Render and clean Docker Compose rehearsal; verify password-reset email path and exact ports.
- [ ] Rehearse jury demo and record outcome.
- [ ] Close #163, #155/#156/#160/#161, #182/#183 only after release-candidate evidence is attached.

Evidence:
- [PR #172](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/172)
- [PR #173](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/173) · [#174](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/174) · [#175](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/175) · [#176](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/176)
- [PR #185](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/185) · [#186](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/186) · [#189](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/189)
- [E2E report draft](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/88d7a0aeb7ef40ccd66ef311b900ccfd32402d88/docs/final/e2e-test-report.md)
- [E2E QA issue #167](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167) · [Integration QA issue #166](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/166)


## 9. Team update incorporated — 18 December 2026

### E2E #189 clarification
- [x] PR #189 is merged. Independent QA reports five positive E2E runs (285/285 assertion checks in aggregate), including controlled 900 ms, 1.5 s and 5 s delays; the negative API rejection test also behaved correctly. All 57 original assertions were preserved.
- [x] Merge-following CI for #189 passed: E2E smoke #95, Contract CI #371, App CI #175 and Compose smoke #9.
- [x] A later develop run #94 failure after #185 was traced by engineering to the smoke test's fixed 450 ms wait: the budget dialog had not closed before assertions. PR #189 waits for the dialog to close. Do not revert #185; #185 is unrelated to that timing failure.
- [x] The earlier #94 two budget assertions were reproduced under delayed real budget PUT responses; PR #189 passed normal and injected-delay runs while preserving all assertions.

### Additional work and open PRs/issues
- [ ] **#178 dependency tooling update:** open. The PR states the 39 Dependabot alerts are in development tools only; production dependencies are unchanged and `npm audit --omit=dev` was 0 for frontend and backend. Candidate updates Vite 8 / Vitest 5 and reports full audit 0/0. Requires Mona's review and merge; rerun CI after merge.
- [ ] **#181 SonarCloud:** open. Initial workflow and OIDC authentication succeeded, but PR analysis, coverage import and Quality Gate remain unverified. Require a main-branch analysis result and recorded Quality Gate.
- [ ] **#180 integration report:** open draft. It contains a substantial baseline report (backend 348/348; memory + SQLite, performance and coverage), but still requires final-candidate rerun, Docker restart-persistence proof with Mona, and update of `docs/sprint-3/backend-test-report.md`. Do not describe the report as missing; it exists as a draft PR.
- [ ] **#184 E2E report:** open draft, conflicts noted with #172 and #181 in `CONTRIBUTIONS.md`. Pelin's update says independent QA tasks are complete, but the report itself explicitly awaits final merged revision, rerun, physical device record and release SHA. Resolve documentation conflicts after the relevant PRs merge; then update and merge report.
- [ ] **#187 / #188 Quick Start singular/plural:** issue #187 is open and PR #188 is open. It fixes “Save 1 subscriptions” / “1 subscriptions added” while preserving retry-only-failed-row behavior. Three regression cases are reported. This is P3 wording scope; include it if the release owner accepts the change, and verify after merge.
- [x] **#177 Docker clean-clone smoke:** merged. Keep a fresh-checkout Compose rehearsal at the final release SHA as a separate PO demo gate.
- [ ] **#184 CONTRIBUTIONS.md conflict:** reconcile after #172 and #181 settle; ensure the final contribution log is not overwritten by branch merge order.
- [ ] **#180 / #184 final reports:** after all relevant PRs are merged, use one final candidate SHA and refresh report links, test counts and coverage. Do not combine results from different local candidates as if they were one build.

### Latest documentation PR #190
- [x] PR #190 opened with the refreshed PO checklist.
- [x] PR #190 head commit `7f8103fcd8b4841398b03331d15a063823d3087f` passed Contract CI #374, App CI #178 and E2E smoke #98.
- [ ] PR #190 review/merge remains pending; CI green is not a substitute for review.

### Updated release decision
**NOT READY FOR FINAL SIGN-OFF.** The budget-smoke timing issue is fixed and #189's merge CI is green. The remaining blockers are final candidate assembly and reruns, #178/#181 review outcomes, draft QA reports (#180/#184), persistence proof, physical Android verification, and live/Docker jury-demo rehearsal.


## 10. Additional team evidence — 18 December 2026

### SonarCloud PR #181 review disposition
- [x] Mona reports the SonarCloud integration PR was opened and all 8 CI checks passed; secretless authentication is configured.
- [ ] Furkan's review is **CHANGES_REQUESTED**, not approval. The review identifies a concrete `sonar-project.properties` formatting defect: `,**/*.png` is on a separate property line and therefore is not part of `sonar.exclusions`. Move it onto the exclusions value and terminate the file with a newline.
- [ ] The PR targets `develop`, while the SonarCloud workflow currently triggers only for pull requests/pushes to `main`. This explains why the PR dashboard says **Not analyzed**; the previously observed Quality Gate belongs to an earlier commit. PO decision: prefer adding `develop` to the pull-request trigger so the Sprint 4 changes can be analyzed before develop is merged to main. If the SonarCloud plan cannot analyze PRs to develop, explicitly document that limitation and require a fresh main analysis after integration.
- [ ] Consider `sonar.coverage.exclusions=prototype/**,scripts/**` so untested utility Python files do not artificially count as zero-coverage product code; confirm scope with QA before adopting.
- [ ] Mona's later message says all 8 CI checks passed and she will run final static analysis after merge. This is not yet evidence of a fresh analysis on the current PR head: the dashboard still displayed "Not analyzed". Require a current analysis ID/result and Quality Gate on the integrated revision.
- [ ] #181 is not approved/merged at this checklist update; do not mark SonarCloud acceptance complete.

### Dependency tooling PR #178
- [x] Mona has submitted approval on #178 (review record shows APPROVED).
- [ ] PR #178 remains open in the repository at this check. Merge and post-merge CI are still required before counting the dependency upgrade as integrated.
- [x] The PR's own report states production dependencies are unchanged and `npm audit --omit=dev` returned zero findings for frontend/backend; the proposed Vite/Vitest updates clear the reported development-tool alerts in the PR environment.

### Quick Start wording PR #188
- [ ] #188 remains open at this check, with three reported regression cases for singular/plural English labels, Turkish wording, and partial-save retry behavior. Include in the final release only after review/merge and CI; the issue is P3 and not a data-integrity defect.

### Current PO checklist PR #190
- [x] Updated this checklist with the team's latest review evidence and decisions.
- [ ] The newest checklist commit is `b943f71f97b9f5ce1b7219d1e1e4f301d8b77de4`. Contract CI #375 passed; App CI #179 and E2E smoke #99 were still in progress at the latest check. Do not describe all checks as green until those runs finish.
- [ ] Reviewer approval and merge of #190 remain pending.

**Current release decision remains NOT READY FOR FINAL SIGN-OFF.** #189's timing fix is merged and independently validated. Remaining gates include the requested #181 corrections plus a fresh SonarCloud analysis, merge/post-merge validation of #178 and decision/validation for #188, final integration/E2E reports, Docker persistence, physical Android verification, and live/demo rehearsal.


## 11. Follow-up check — 18 December 2026

- [x] **PR #191 documentation CI:** current head `1ff60eb4650fc32da71bb75c8dd622c8d5f525b5` passed Contract CI #379, App CI #183 and E2E smoke #103. PR #191 remains open pending Ece's review; green CI does not equal merge or PO sign-off.
- [x] **PR #181 Sonar configuration correction:** current `sonar-project.properties` now contains `**/*.png` on the `sonar.exclusions=` value. Mona documented that the workflow intentionally remains main-only due to the current SonarCloud plan limitation. The PR #181 bot comment reports Quality Gate passed, zero new issues and zero security hotspots for PR #181. The final integrated main-branch analysis is still required after develop→main; record its analysis result in the final report.
- [x] **PR #178 review:** Mona's APPROVED review is present and the PR's App CI #151, E2E smoke #71 and Contract CI #345 all passed. PR remains open at this check; merge and post-merge develop validation are pending.
- [ ] **PR #181 human review:** Furkan's review remains CHANGES_REQUESTED in the recorded review history, although Mona says the requested configuration correction is now committed. Request a fresh Furkan approval after he rechecks the current head; do not infer approval from the bot's Quality Gate.
- [ ] **PR #180 / #184 reports:** PO comments are posted. #180 must attach real Docker restart-volume evidence and final candidate SHA. #184 must reconcile axe's 152 incomplete node observations/14 incomplete contrast-related checks, separate them from the 48 targeted scans and pixel-ratio samples, and add physical Android status.
- [ ] **PR #188 wording:** still open and has no recorded independent review; decide whether to include this P3 change before release freeze, then require CI and regression check.
- [ ] **PO PR #191:** all CI green, review pending; merge only after reviewer approval and normal repository checks.

**Release decision unchanged: NOT READY FOR FINAL SIGN-OFF.** There is meaningful progress on documentation CI, Sonar configuration and the dependency PR review, but the integrated release candidate, final QA reports, Docker persistence evidence, physical-device verification and demo rehearsal remain outstanding.


## 12. Dependency PR merge confirmed — 18 December 2026

- [x] PR #178 merged into `develop` at `07e5d12f8029242cc1de39c4efc219cd8ac14fad` on 18 December 2026.
- [x] Pre-merge PR checks were green: App CI #151, E2E smoke #71 and Contract CI #345.
- [ ] Require post-merge validation on the updated `develop` head, then include the dependency update in the final integrated release-candidate SHA.
- [ ] PR #181 remains open. The PNG exclusion syntax has been corrected and Mona intentionally retained main-only SonarCloud workflow due to plan limits. Furkan's recorded review is still CHANGES_REQUESTED; obtain a fresh approval after re-review. The PR bot's Quality Gate Passed comment is useful PR analysis evidence but is not the final main-branch analysis.
- [ ] PR #191 remains open with green Contract CI #379, App CI #183 and E2E smoke #103; review by Ece is still pending.
- [ ] PRs #180 and #184 remain draft reports; the PO evidence requests posted earlier are not yet satisfied in repository records.

**Release decision remains NOT READY FOR FINAL SIGN-OFF.** #178 is no longer a pending merge item; it is merged to develop. The remaining integration, SonarCloud, formal report, device, persistence and demo gates still apply.


## 13. Verification refresh — 18 December 2026

- [x] **PR #190 latest checklist head:** commit `bc8c33894027c44c2b6c2c8b81a9aea6b075dccf` passed all five current checks: Docker build/persistence/production-auth, backend type-check/tests, real-browser E2E smoke, OpenAPI contract validation, and frontend type-check/tests. PR #190 remains open and awaits Ece's review; do not merge or sign off without review.
- [x] **PR #178 post-merge develop checks:** merged commit `07e5d12f8029242cc1de39c4efc219cd8ac14fad` has six successful checks, including clean-clone Docker Compose, Docker persistence/production-auth, backend tests, frontend tests/build, E2E smoke and OpenAPI contract validation. The commit status endpoint has no separate status contexts; the six check-runs are the evidence.
- [ ] **PR #180 / #184:** no QA response resolving the PO evidence requests is present in the latest issue comments. Keep both reports DRAFT and retain the requested final-SHA, rerun, persistence/accessibility and physical Android evidence gates.
- [ ] **PR #181:** no fresh Furkan approval is present; review history still records CHANGES_REQUESTED. The PR bot's Quality Gate result is not a substitute for reviewer approval or the final main-branch analysis.
- [ ] **PR #191:** no Ece review is recorded yet. Its previously reported three CI checks remain green, but review/merge is still pending.

**Release decision remains NOT READY FOR FINAL SIGN-OFF.** The #178 merge now has successful post-merge checks, and the latest #190 checklist commit has five green checks. Formal QA report completion, Sonar reviewer disposition/final main analysis, reviewer approvals, physical Android verification and final demo rehearsal remain open.


## 14. Latest CI and QA follow-up — 18 December 2026

- [x] **PO checklist PR #190 head** `88c2e4760343dd1847bdc5652b12c5c264bc9d42`: all five checks are now successful — Docker build/persistence/production auth, OpenAPI contract, frontend type-check/tests/build, backend type-check/tests, and real-browser E2E smoke. The PR remains open and requested reviewer Ece has not submitted a review. CI success is not merge approval.
- [x] **QA report follow-up comments:** PO added a factual accuracy request to #180 to separate the historical #173–#176 QA run from current develop at #178 merge SHA `07e5d12f8029242cc1de39c4efc219cd8ac14fad` and from the still-pending final-candidate rerun. PO also flagged conflicting frontend coverage totals in #184 and requested reconciliation against `six-coverage.json`. No author/QA response or report-head update is present yet; both reports remain DRAFT.
- [x] **Branch snapshot:** current `develop` head is `07e5d12f8029242cc1de39c4efc219cd8ac14fad`; current `main` head is `5d3bfb8855b76e5cc3a30708f0b7fbb763241bd2`. The two branches are not integrated; do not treat develop QA as final-main acceptance.
- [ ] **PR #181:** Furkan's recorded review remains CHANGES_REQUESTED. The corrected PNG exclusion and documented main-only workflow do not themselves clear the review. Keep fresh human approval and final main Sonar analysis as gates.
- [ ] **PR #191:** remains open with its three previously verified checks green; no Ece review is recorded.
- [ ] **PR #180 / #184:** still open with no updated report commits; maintain DRAFT status and do not close the linked defects or grant release acceptance.

**Release decision remains NOT READY FOR FINAL SIGN-OFF.** The latest PO checklist CI is fully green, but documentation review, QA report revisions, develop→main integration, final-main Sonar analysis, physical Android verification and demo rehearsal remain outstanding.



## 15. Latest PO follow-up — 18 December 2026 (17:09 TRT)

- [x] **Latest checklist CI:** commit `2f97c6dc362c5c01e335ea2fcc7f53a55dd54180` completed all five checks successfully: Docker build/persistence/production auth, backend type-check/tests, frontend type-check/tests/build, OpenAPI contract validation, and real-browser E2E smoke.
- [x] **Status communicated:** the successful CI result and remaining release gates were posted to PR #190 and PO tracking issue #169. No new PR or issue was opened.
- [ ] **PR #190 reviewer:** still open; Ece is requested and no review is recorded.
- [ ] **PR #191 reviewer:** still open; Ece is requested and no review is recorded.
- [ ] **PR #181 reviewer:** Furkan's latest recorded review remains CHANGES_REQUESTED; no fresh approval is recorded. The corrected PNG exclusion and main-only workflow decision do not constitute approval.
- [ ] **PR #180 / #184:** both remain unchanged DRAFTs with no new author commits or review records. Keep the integration report blocked on final-candidate SHA and actual Docker restart-persistence evidence; keep the E2E report blocked on reconciled coverage totals, complete accessibility evidence, and physical Android status.
- [ ] **Final integration/deployment:** develop remains at `07e5d12f8029242cc1de39c4efc219cd8ac14fad` and main at `5d3bfb8855b76e5cc3a30708f0b7fbb763241bd2` at this verification. No develop→main integration, final-main Sonar analysis, or live Render verification is evidenced here.

**Release decision remains NOT READY FOR FINAL SIGN-OFF.** The PO checklist branch is CI-green, but reviewer approvals, final QA report evidence, final-main validation, physical Android verification, and live deployment/demo rehearsal remain outstanding.


## 16. Team handover and accessibility scope decision — 19 December 2026

### New frontend QA fixes
- [x] **PR #194 / issue #193 (320 CSS px and 400% zoom reflow):** current head 75531304cf7563f914049ebe4ef9dedbf5759603 has six successful checks, including Docker/persistence/auth, clean-clone Compose, backend, frontend, E2E smoke and OpenAPI contract. PR remains open and requests Pelin's independent review; do not close #193 until review and acceptance evidence are recorded.
- [x] **PR #195 / issue #160 (cross-tab account switch):** current head c09556e9eafd0d5a1cbd67553d8c01265262db33 has six successful checks. Its report records 70/70 account-switch trials passing on the branch, compared with reproduced failures on develop. PR remains open and requests Pelin's independent review. Physical Android OS-banner verification is still separate and unverified.
- [ ] Do not merge or close #160/#193 solely on green CI; wait for Pelin's independent QA review and verify post-merge on the integrated candidate.

### QA report progress
- [x] **PR #180 integration report:** updated head 2335f557eadaf897d6fee286ade2d92231f2b01e now addresses PO accuracy comments: historical vs current develop evidence is separated, Docker persistence links to Compose smoke #12 and App CI #185 are included, password-reset rate limit is documented, and Vitest-version coverage figures are distinguished. Baran says the report remains DRAFT pending final release-candidate SHA/rerun and final backend report counts.
- [x] **PR #184 E2E report:** updated head 3038d9b1cccdf2d5c0120b5778894b104388c79e records current develop HOLD, #160 account-switch regression, #193 reflow issue, 152 inconclusive axe observations, contrast sampling limitations, and Windows Narrator partial evidence. Keep DRAFT and rerun after the final fix set is integrated.
- [x] **PO screen-reader scope decision posted to #184 and #169:** Windows Narrator evidence is PARTIAL / NOT VERIFIED. Only the Quick Start opening prompt was confirmed. The dialog-role announcement, remaining prompts, validation/success messages, Budget, Notifications and focus behavior were not completed. This is a known limitation, not a PASS and not proof of failure.
- [ ] **Manual screen-reader verification:** keep the gate OPEN until an independent team member completes the manual checklist on the integrated candidate. If release leadership proposes shipping without that retest, require explicit release-owner approval and disclose the limitation; PO sign-off must not imply screen-reader/WCAG conformance.
- [ ] **Physical Android:** remains a separate NOT VERIFIED gate; browser showNotification checks do not establish real OS-banner delivery.

### Other remaining work / release hold
- [ ] PR #194 and #195 independent QA review by Pelin.
- [ ] PR #188 wording fix and remaining integration PRs reviewed/merged in the agreed order.
- [ ] Final release-candidate SHA, integrated reruns, SonarCloud main analysis, live Render verification, physical Android and jury-demo rehearsal.
- [ ] Final QA reports #180/#184 marked ready only after final candidate evidence is attached.

**Release decision remains NOT READY FOR FINAL SIGN-OFF.** CI is green on #194/#195, and the report accuracy issues in #180 have been addressed, but independent reviews, final-candidate reruns, manual screen-reader verification or an explicitly approved exception, physical Android, final-main SonarCloud and deployment/demo evidence remain open.


## 17. Reviewer follow-up and post-#178 coverage correction — 19 December 2026

- [x] **PR #190 approval:** reviewer approved the current checklist PR after checking docs-only diff and repository references. Non-blocking corrections identified: update the stale top-level #178 status and clarify that the old Vitest 2.1.9 coverage figures are pre-#178 historical values. The post-#178 develop run uses Vitest 5.1.2 and reports statements 90.58%, branches 86.57%, functions 91.31%, lines 94.23%. Do not mix these figures with the pre-#178 Vitest 2 figures.
- [x] **PR #191 approval:** reviewer approved the two docs files and verified Docker fallback instructions. Non-blocking corrections identified: remove stale #178-open status and replace pre-#178 coverage figures with the post-#178 Vitest 5.1.2 figures above.
- [x] **PR #188:** independent QA APPROVED the singular/plural copy fix; all five current checks are green. Approval is limited to the copy change; release remains HOLD.
- [ ] **PR #190 / #191 corrections:** update their stale #178 references and coverage version notes before merge. Do not merge a document containing contradictory current status.
- [ ] **PR #181:** latest human review remains CHANGES_REQUESTED; bot Quality Gate is not a substitute for fresh reviewer approval. Main-only SonarCloud workflow limitation remains documented; final main analysis still required.
- [ ] **PR #194 / #195:** six CI checks each are successful, but independent QA review by Pelin is still pending.
- [ ] **Final release remains blocked:** PR #180/#184 final candidate reruns, physical Android, manual screen-reader completion or explicit release-owner exception, live Render, and demo rehearsal remain open.

**Release decision: NOT READY FOR FINAL SIGN-OFF.**


## 18. Evidence reconciliation — frontend vs backend coverage and QA report review — 19 December 2026

- [x] **Coverage clarification:** the 90.58 / 86.57 / 91.31 / 94.23 figures are the post-#178 FRONTEND V8 coverage in #184 (Vitest 5.1.2). The 98.14 / 95.20 / 96.93 / 99.75 figures are the post-#178 BACKEND V8 coverage in #180 / App CI #185 (Vitest 5.1.2). They are different suites, not conflicting measurements of the same suite.
- [x] **PR #180 author response reviewed:** Baran's updated report separates historical main, current develop at 07e5d12, and pending final candidate; documents password reset max 3 requests per address per 15 minutes; links Docker persistence to Compose smoke #12 and App CI #185; and records backend 348/348 with backend coverage 98.14 / 95.20 / 96.93 / 99.75. Keep DRAFT until final release-candidate rerun and final SHA are added.
- [x] **PR #184 current evidence reviewed:** integrated develop at 07e5d12 remains HOLD; the 8/10 account-switch duplicate regression and 16/16 reflow reproduction are documented on the defective develop candidate. The report clearly keeps 152 axe observations inconclusive and Narrator partial. Keep DRAFT; rerun after #194/#195 are reviewed and integrated.
- [ ] **#194 / #195:** six CI checks each are green, but independent QA review by Pelin is outstanding. Their results must be included in final integrated rerun, not retroactively treated as evidence for develop 07e5d12.
- [ ] **Final candidate:** run backend and frontend coverage independently, identify Vitest version and exact SHA, attach matching CI artifacts. Do not copy either current develop coverage figure into final acceptance without rerun.

**Release remains NOT READY FOR FINAL SIGN-OFF.**


## 19. Reviewer comment reconciliation and current CI — 19 December 2026

- [x] **Latest PR #190 checklist commit** 9f0d6bf861a7d9fb11da4158b3a1462f4afa3a70 now has all five checks successful: Docker build/persistence/production auth, frontend, backend, OpenAPI and real-browser E2E smoke.
- [x] **Latest PR #191 MVP Validation commit** 4d0aae3da8a2534590d98e5975873bd610ba9479 now has all five checks successful: Docker build/persistence/production auth, frontend, backend, OpenAPI and real-browser E2E smoke.
- [x] **Reviewer note on #190 / run #74:** the USD/TRY rate is already fixed at USD = 50 in FixedRateProvider. The unresolved historical run #74 issue is the missing 1200/12 subscription contribution and likely fixed-wait timing, not an unconfigured exchange rate. Root cause is not claimed as proven; run #75 passed and the final candidate still needs a rerun.
- [ ] **Fresh review after latest commits:** Ece's recorded approvals on #190 and #191 refer to earlier heads (before commits 9f0d6bf and 4d0aae3). The new commits are CI-green but have not yet received fresh review of their latest content. Keep both PRs open until the updated diffs are reviewed.
- [ ] **Release blockers unchanged:** #194/#195 Pelin review; #181 fresh human approval and final main SonarCloud analysis; #180/#184 final candidate reruns; manual screen-reader disposition; physical Android; Render and jury rehearsal.

**Release remains NOT READY FOR FINAL SIGN-OFF.**


## 20. Latest PR verification and independent QA criteria — 19 December 2026

- [x] **PR #190 latest checklist head** `ea29d39ee58e0cff50b1b51c3ae6f7eb58a8bd57`: all five checks completed successfully (Docker build/persistence/production auth, backend, frontend, OpenAPI contract, and real-browser E2E smoke). Ece's existing APPROVED review is on older commit `1f8fcf2`; fresh review of this latest head remains required. PO posted the current CI result and review requirement to #190.
- [x] **PR #191 latest validation-report head** `4d0aae3da8a2534590d98e5975873bd610ba9479`: all five checks completed successfully. Ece's existing APPROVED review is on older commit `1ff60eb`; fresh review of this latest head remains required.
- [x] **PR #194 (#193 reflow) and #195 (#160 account switch):** each still has six successful CI checks. No independent review is recorded yet; Pelin remains the requested reviewer.
- [x] **PO QA criteria posted to #194:** independently verify 320 CSS px at 800 px and 240 px viewport heights, no horizontal overflow, Sign out visibility and keyboard reachability, and preserved accessible table semantics for ForecastChart. Record browser/version and evidence.
- [x] **PO QA criteria posted to #195:** independently verify the actual IndexedDB path across two real Chromium tabs (not just the mocked unit test), shared mark visibility after transaction commit, lock release ordering, retry after refused delivery, and duplicate-free account-switch trials. Record browser/version and evidence. Physical Android OS-banner delivery remains a separate NOT VERIFIED gate.
- [ ] **PR #181:** Furkan's recorded CHANGES_REQUESTED review remains uncleared; require fresh human review/approval. Main-only SonarCloud workflow limitation is documented; final main analysis and Quality Gate evidence remain required after integration.
- [ ] **PR #180/#184:** retain DRAFT until one final integrated candidate SHA, matching rerun artifacts, accessibility disposition, physical Android status and all report links are attached.
- [ ] **Defect closure:** keep #160 and #193 open until independent QA and final integrated-candidate verification. Keep #155/#156/#161 and related accessibility findings open until the same release-level evidence is complete.
- [ ] **Integration and release:** develop remains `07e5d12f8029242cc1de39c4efc219cd8ac14fad`; main remains `5d3bfb8855b76e5cc3a30708f0b7fbb763241bd2` at this verification. No final develop→main integration or final-main Sonar analysis is evidenced.

**Release decision remains NOT READY FOR FINAL SIGN-OFF.** All current PR checks noted above are green, but fresh reviews for #190/#191, Pelin's independent QA for #194/#195, #181 human review, final integrated QA, accessibility/device evidence, deployment validation and demo rehearsal remain outstanding.


## 21. Team handoff confirmation — 19 December 2026

- [x] **PR #181 configuration rechecked:** `sonar-project.properties` on head `e7a58dc0211045b5b63c74511cfb6d5e3ed4a83a` now has `**/*.png` correctly included in the `sonar.exclusions=` property. Furkan's historical review remains CHANGES_REQUESTED on an older commit; only Furkan can provide the fresh reviewer disposition. Mona's next engineering action is to rebase/reapply #181 on the updated `develop` as agreed by the team, then obtain fresh review and final main analysis after integration.
- [x] **PR #190 latest checklist commit** `865fff2b58bc6aa35649ebe7ccc0d16cbdda1d03` completed all five CI checks successfully. This confirms the latest PO checklist update is CI-green.
- [x] **Team handoff received:** #194 and #195 have green CI and no further PO code change is requested. Remaining owners are Pelin for independent QA on both PRs, Meriç for merge after QA/review conditions are met, and Mona for the #181 develop rebase. Do not merge #194/#195 before independent QA acceptance.
- [ ] **Communication handoff:** Furkan's prepared bilingual #181 review text must be posted by Furkan (or the authorized reviewer) and shared with Baran. The screenshots received by the PO do not contain the actual prepared bilingual review text, so it must not be reconstructed or attributed to Furkan from memory.
- [ ] **PO release gates remain:** final integrated candidate rerun, report updates #180/#184, final main SonarCloud analysis, manual screen-reader disposition, physical Android notification verification, live deployment and jury rehearsal.

**Release decision remains NOT READY FOR FINAL SIGN-OFF.** The latest PO checklist CI is green; outstanding actions are assigned to the named engineering/QA owners and the final release evidence is still incomplete.


## 22. Reviewer requests renewed on current documentation heads — 19 December 2026

- [x] **PR #190:** Ece's review was re-requested against current head `0e329a7cbecb0ca6bb987961b342aa9b6347a521`; the previous approval predates this head. Latest head CI remains 5/5 successful. A concise PO comment records the exact SHA and asks for review of sections 20–21.
- [x] **PR #191:** Ece's review was re-requested against current head `4d0aae3da8a2534590d98e5975873bd610ba9479`; the previous approval predates this head. Latest head CI remains 5/5 successful. A PO comment records the exact SHA and asks for review of the latest coverage/evidence reconciliation.
- [ ] Wait for Ece's new review decisions before merging either documentation PR. Existing approvals on old commits are not treated as approval of the current heads.
- [ ] #181 remains on head `e7a58dc0211045b5b63c74511cfb6d5e3ed4a83a`; six CI checks are green, but Furkan's review remains CHANGES_REQUESTED on older head `23f39af`. Mona's agreed rebase onto updated develop and fresh review remain outstanding.
- [ ] #194/#195 remain six-check green and awaiting Pelin's independent QA. Do not merge before that review.
 
**Release decision remains NOT READY FOR FINAL SIGN-OFF.**


## 23. Release-candidate update — 19 December 2026, 23:16–23:20 UTC+3

This section supersedes earlier status statements in sections 20–22 where the PR merge state or candidate SHA has since changed.

- [x] **Integrated develop candidate:** `98093f347c820b0c231f297715200a120cc7fc19` is the current `develop` HEAD.
- [x] **Candidate CI:** all six checks on that exact SHA completed successfully: Docker build/persistence/production auth; real-browser E2E smoke; backend type-check/tests; frontend type-check/tests/build; Compose clean-clone smoke; OpenAPI contract validation.
- [x] **PR #194:** merged into develop on 19 December at 20:08 UTC. Pelin and Meriç approvals are recorded.
- [x] **PR #195:** merged into develop on 19 December at 20:06 UTC. Pelin and Meriç approvals are recorded.
- [x] **PR #181:** merged into develop on 19 December at 12:40 UTC (merge commit is in the current develop history).
- [x] **PR #190:** Ece's latest review on checklist head `265b290` confirms the earlier non-blocking points are satisfied. The current checklist branch head is `522835fa33be9b77de243fc5a92d9e404ea74f10` before this update; its CI had 5/5 successful checks.
- [x] **PR #180:** Ece confirmed the non-blocking report corrections (password reset limit, Docker persistence references, coverage-version labels and historical/current separation). PO reiterated the six final evidence gates against candidate `98093f3`. The PR remains DRAFT until Baran updates it with exact candidate rerun outputs, candidate-matched Docker evidence/artifacts, regression results and links.
- [x] **PR #196:** Ece's chronology comment was addressed in section 11.1: the 11 tests were added on 13 December after Sprint 3 measurement; no backend tests were added in Sprint 4. PO asked Baran to add results only after rerunning on the exact candidate SHA. PR remains DRAFT.
- [x] **PR #184:** Pelin's report contains independent isolated-pair QA evidence for #194/#195, but it predates integrated candidate `98093f3`. PO asked Pelin to refresh the report on the exact integrated SHA and preserve the unresolved accessibility/device limitations unless new evidence closes them.
- [ ] **Final report evidence:** #180 and #196 must include actual backend commands/results on `98093f3` and matching CI artifacts. Green CI is not a substitute for report-specific measurements or artifact links.
- [ ] **Frontend final evidence:** #184 must include full rerun on `98093f3`, updated defect/traceability status, screen-reader disposition, and physical Android status.
- [ ] **Release to main:** main remains `5d3bfb8855b76e5cc3a30708f0b7fbb763241bd2`; no develop-to-main release merge or final tag is evidenced. Final main SonarCloud analysis, deployment identity/live SMTP check and jury demo rehearsal remain required.
- [ ] **Defect closure:** do not close #155/#156/#160/#161/#163/#167/#193 solely because PRs #194/#195 merged. Close only after the integrated candidate evidence and their issue-specific acceptance criteria are recorded.
 
**Release decision: NOT READY FOR FINAL SIGN-OFF.** Candidate CI is 6/6 green and the major code PRs are integrated, but final report reruns, accessibility disposition, physical Android verification, release-to-main and deployment/demo evidence remain open.


## 24. Integrated QA closeout reconciliation — 20 December 2026

- [x] **PR #184 latest reviewed head:** `c7e6f0d6bd6263dadb579dfd551a458de07d1357` has 7/7 successful checks. PO submitted a COMMENT review, not APPROVE. The report is correctly scoped to integrated candidate `98093f347c820b0c231f297715200a120cc7fc19`.
- [x] **Linked defects:** #155, #156, #160 and #161 are individually CLOSED (GitHub timestamps 20 Dec 09:26:13Z–09:26:22Z) after integrated candidate QA. PR #184 Section 12 was corrected in commit `fbbb2515163b7695cccefad7c04407db52835435` to remove the stale statement that all four remain open.
- [ ] **Aggregate #163:** remains OPEN for release-level closeout. The four linked bug closures do not resolve the separate accessibility/device gates.
- [ ] **Accessibility:** 152 axe observations remain INCOMPLETE / INCONCLUSIVE; Windows Narrator remains PARTIAL / NOT VERIFIED. Require selector/view-level disposition or an explicit, documented release-owner acceptance of the limitation. No WCAG/screen-reader conformance claim.
- [ ] **Responsive focus:** #193 remains OPEN pending Furkan's explicit focus-order technical decision and linked evidence, despite successful integrated reflow tests.
- [ ] **Physical Android:** remains NOT VERIFIED pending a deployment matching candidate SHA and actual device evidence.
- [x] **PR #192:** current head `bfd8d5557596097e1143506e6744c37e78438eed` has 6/6 checks and both Ece and Furkan approvals. Live password-reset email delivery still requires a final deployed-candidate end-to-end test.
- [ ] **PR #197:** Q4/Q5 PO decisions are recorded in GitHub, but `docs/architecture/architecture.md` on develop still contains both [Pending] markers; Ece must reconcile the document before the architecture record is considered complete.

**Release decision remains HOLD / NOT READY FOR FINAL SIGN-OFF.**


## 25. Final owner decisions and remaining release gates — 20 December 2026

- [x] **#193 focus-order decision:** Furkan confirmed the header Tab sequence is logical on candidate `98093f3`; forward and reverse traversal, visible focus, and dialog return evidence are recorded. PO accepted the two pre-existing observations (bottom navigation before header; Settings focus after Notifications) as documented, non-blocking behaviors for this release candidate. They were not introduced by #193. PO disposition posted to #193; owner closure requested.
- [x] **#163 technical acceptance:** Furkan confirmed candidate `98093f3` locally: frontend 286/286, backend 348/348, E2E smoke 59/59, clean build; all four linked defect criteria satisfied. PO agrees the technical criteria are met. Issue-owner closure by Meriç remains pending to avoid unintended Sprint-2/Sprint-4 board automation.
- [x] **#188 Quick Start copy:** independent approval and 5/5 CI are present. PO confirms the precondition for merge is met; merge/defer remains Meriç's release-freeze decision. If deferred, #187 remains a non-blocking P3 copy item.
- [ ] **Android physical verification:** Mona has the detailed six-scenario Chrome-on-Android test procedure for candidate `98093f3`. The procedure explicitly tests browser notifications while Chrome is open; closed-app push is out of scope by design (#69). Await authorized Render deployment matching the exact candidate SHA, then device evidence.
- [ ] **Deployment authorization:** Meriç/Ece must confirm authorization. Technical feasibility alone is not deployment authorization.
- [ ] **Narrator:** independent Windows Narrator verification or explicit release-owner acceptance of the documented limitation remains outstanding.
- [ ] **Live password-reset email:** rerun after final deployment; assign a named verifier and attach evidence.

**Release remains HOLD / NOT READY FOR FINAL SIGN-OFF until the remaining manual/deployment gates are resolved or explicitly accepted by the release owner.**


## 26. Architecture traceability and final documentation PRs — 20 December 2026

- [x] **#197 architecture update:** current head `ea80a0be187335ed57b43771e0141054a4412e66`; six CI checks green; Meriç approved the current head. Q4/Q5 PO decisions are now recorded in `architecture.md`. Furkan's approval is on prior commit `10b3e9c`; PO requested a refreshed review on the current head before merge.
- [x] **#198 requirements traceability:** current head `8beaf0c4d043141f56d3611073d8d8e57fe7d1d3`; six CI checks green. Traceability table maps SRS → OpenAPI → architecture → tests, including all 20 API operations. Ece addressed Furkan's non-blocking notes: NFR-PRF-01 now points to the integration report and performance test while explicitly identifying the architecture-document gap; production E2E smoke coverage for US-01–US-06 is listed. Furkan's approval is on prior commit `889ad142`; PO requested a refreshed review of the current head.
- [x] **#192 deployment documentation:** current head `bfd8d5557596097e1143506e6744c37e78438eed`; six CI checks green; Furkan and Ece approvals recorded on the current head. Existing Brevo SMTP behavior, delivery limitations, Mailpit demo fallback, and backup/restore documentation are included. Final live password-reset verification remains a separate release gate.
- [ ] **#168 architecture closeout:** remains open until architecture documentation is merged, contradictions are resolved, defense material is ready, and team rehearsal is recorded.
- [ ] **#165 SonarQube report:** Mona's final SonarQube/SonarCloud report and metrics remain required; architecture review by Ece follows when the report is available.

**Merge control:** #197 and #198 are not treated as fully review-approved on their current heads until Furkan refreshes the older approvals. No merge or release approval is implied by green CI alone.


## 27. Final QA merge and staging password-reset evidence — 21 December 2026

- [x] **PR #184 merged into `develop`:** merged 20 Dec 2026 at 20:06 UTC; merge commit `7467e61738e812446bc8886cd392479071ec68e0`; PR head `97841c24d43afcf14473d60c49a2b941e628c538). All seven reported checks on the final PR head are green.
- [x] **Issue #167 closed:** closed 20 Dec 2026 at 21:25 UTC after the formal E2E report/evidence handoff.
- [x] **Staging password reset PASS (Mona's authorized test):** real Brevo email received; reset link targeted staging; password update succeeded; new-password login succeeded; old-password rejection succeeded. Staging candidate SHA: `8c75825818afccaabfd2094bbb6c0728ca6c6c02`. This PASS is attributed to Mona's authorized test, not an independent PO repeat.
- [x] **QA evidence updated by Pelin:** report, RTM and evidence references updated at commit `78e7cfa`; PR #184 merged with submission disclosures.
- [ ] **Independent password-reset repeat:** still not performed by PO; no separate authorized QA mailbox was available. Do not describe this as independently repeated.
- [ ] **Production live password-reset verification:** not yet performed; production remained untouched/auto-deploy OFF in the recorded evidence. Verify only after authorized production deployment.
- [ ] **Android staging banner:** NOT VERIFIED; local Redmi 13C USB delivery/tap is supplemental local evidence only.
- [ ] **Accessibility limitations:** 152 axe observations remain Category C / unverified; Windows Narrator remains PARTIAL / NOT VERIFIED. No WCAG or screen-reader conformance claim.

**PO interpretation:** #184's merge and Mona's staging PASS are verified project milestones. They do not establish production email delivery, staging Android banner acceptance, independent QA repetition, or full accessibility conformance. Retain the documented freeze limitations and complete the remaining release gates before final sign-off.
