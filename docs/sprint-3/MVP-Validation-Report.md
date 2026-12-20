# MVP Validation Report
## Subscription Tracking System – Sprint 3

**Team:** Team 5 – SENG 321  
**Project:** Subscription Tracking System  
**Validation date:** 13 December 2026  
**Environment:** Deployed Render MVP; mobile and desktop browsers  
**Validation role:** Product Owner  
**Reference:** Sprint 3 SRS v0.6  
**Status:** Final – Product Owner Validation

---

## 1. Purpose

This report records Product Owner validation of the deployed MVP against the Sprint 3 requirements and acceptance criteria. It summarizes the tested workflows, observed results, and remaining known limitations.

## 2. Executive Summary

The Product Owner tested the principal MVP workflows, including subscription management, category-based spending, budget thresholds, free-trial tracking, payment calendar and reminders, forecasting, scenario simulation, savings recommendations, predefined subscription selection, authentication, account data separation, and application restart behavior.

The tested workflows passed. Two earlier observations were also addressed by the team in PR #150, which has since been merged:
- Android Chrome browser notifications now use a service worker and include an immediate test-notification control.
- During a free trial, the subscription card displays the first paid charge date rather than a renewal date that falls within the trial period.

The Render Free deployment has a documented infrastructure limitation: data may be reset after a server restart, deployment, or inactivity-related spin-down. The application-level restart check performed during this validation should not be interpreted as proof of persistence across those infrastructure events.

## 3. Validation Results

| Requirement / Area | Feature | Result |
|---|---|---|
| US-07 | Categories and category chart | PASS |
| US-08 | Free-trial tracking and first-charge display | PASS |
| US-09 | Payment calendar and notifications | PASS |
| US-10 | Twelve-month forecast and extended-date behavior | PASS |
| US-11 | Monthly budget, WARNING and EXCEEDED states | PASS |
| US-12 | Scenario simulator | PASS |
| US-13 | Smart Savings Assistant | PASS |
| US-14 | Predefined subscription selection | PASS |
| S3-AUTH-01 | Desktop login and logout | PASS |
| S3-DB-02 | User data isolation | PASS |
| Application-level restart | Data availability after restarting/reopening the application | PASS |

**Infrastructure limitation:** Persistence across Render server restarts, deployments, or spin-down events remains subject to the documented Render Free plan limitation.

## 4. Detailed Test Results

### 4.1 US-07 – Subscription Categories and Category Chart

**Result: PASS**

- Netflix was displayed under the Video & TV category.
- The Dashboard displayed category-based spending information.
- Monthly and yearly spending views were available.
- During the earlier test, Video & TV represented TRY 500.00 and 100% of the monthly subscription total.

### 4.2 US-08 – Free-Trial Tracking

**Result: PASS**

- A YouTube Premium subscription was created with the free-trial option enabled.
- The application displayed the free-trial status and remaining trial period.
- An earlier discrepancy showed a renewal date of 25 December 2026 while the trial end date was 31 December 2026.
- PR #150 addressed this display issue. During a trial, the subscription row and detail panel now display **First charge** using the first paid payment date from the forecast.
- The updated first-charge behavior was included in the team's merged fix and was covered by the subsequent validation.

### 4.3 US-09 – Payment Calendar and Reminders

**Result: PASS**

- The Payment Calendar opened and supported month navigation.
- Payment entries and amounts were displayed.
- Test email delivery was verified.
- Scheduled reminder delivery was tested successfully.
- Browser notification permission and notification delivery were tested.
- PR #150 fixed Android Chrome notification delivery by using a service worker and added a **Send a test notification** control.
- Reminder timing follows the configured 1-, 3-, or 7-day schedule for payments or trial endings.

### 4.4 US-10 – Twelve-Month Forecast

**Result: PASS**

- The forecast view was tested.
- Behavior for dates beyond the initial twelve-month overview was checked.
- An earlier zero-total forecast was consistent with the Netflix renewal date falling outside the displayed period (December 2026 through November 2027); this was clarified by the team and was not treated as a confirmed calculation defect.

### 4.5 US-11 – Monthly Budget Limit and Warning

**Result: PASS**

Budget configuration, persistence after refresh, and threshold behavior were tested.

Earlier observed checks:
- Budget TRY 800; monthly spending TRY 500; remaining budget TRY 300; usage 63%.
- Budget TRY 625; monthly spending TRY 500; usage 80%; the application displayed a WARNING message.
- Budget TRY 400; monthly spending TRY 500; usage 125%; the application displayed an exceeded-budget warning.

Additional EXCEEDED test:
- Monthly spending: TRY 50.
- Monthly budget: TRY 25.
- Budget usage: 200%.
- Amount over limit: TRY 25.
- Displayed message: **Budget exceeded (200%).**

The percentage and excess amount were calculated correctly.

### 4.6 US-12 – Scenario Simulator

**Result: PASS**

Netflix was selected in the scenario simulator.

Earlier observed simulation values:
- Current monthly expense: TRY 666.00
- Simulated monthly expense: TRY 0.00
- Estimated monthly savings: TRY 666.00
- Estimated annual savings: TRY 7,992.00

The simulator presented an estimate and did not execute an actual subscription cancellation.

### 4.7 US-13 – Smart Savings Assistant

**Result: PASS**

The Savings Assistant generated suggestions based on the available subscriptions, including suggestions related to subscription share and subscriptions in the same category. No automatic subscription cancellation or modification was observed.

### 4.8 US-14 – Predefined Subscription Selection

**Result: PASS**

The predefined catalog included services such as Netflix, YouTube Premium, Disney+, Amazon Prime, BluTV, Exxen, Gain, and TOD.

Selecting a predefined service populated the relevant service information in the form. Price and renewal date remained fields for user input.

### 4.9 S3-AUTH-01 – Desktop Authentication

**Result: PASS**

Desktop login and logout were tested successfully.

### 4.10 S3-DB-02 – User Data Ownership and Isolation

**Result: PASS**

A second account was used to verify data separation. The second account did not display the first account's private Netflix or YouTube Premium subscription records.

### 4.11 Application Restart Behavior

**Result: PASS – APPLICATION-LEVEL CHECK**

The application was restarted/reopened during validation and the expected subscription data remained available.

**Scope note:** This result records the application-level check performed by the Product Owner. It does not establish persistence across Render server restarts, deployments, or inactivity-related spin-down events.

## 5. Observations and Follow-up Fixes

### 5.1 Temporary Subscription Visibility After Pause

During an earlier manual test, clicking Pause on Netflix produced a "Subscription not found" message, and the subscription temporarily disappeared from the list and Dashboard. After subsequent reloads and retrying the connection, Netflix appeared again.

The underlying cause was not established. This was reported in GitHub Issue #60 and should remain tracked as a potential visibility or data-consistency issue.

**Root Cause Identified & Fixed:** The issue was caused by Render Free Tier deleting the database while the client retained a valid JWT session. This auth vulnerability was tracked in #146, fixed in PR #147, and verified by QA to properly sign out the user.

### 5.2 Free-Trial First-Charge Display

The earlier mismatch between the trial end date and the displayed renewal date was addressed by PR #150. The updated interface displays **First charge** during the trial, using the first paid payment date from the forecast.

### 5.3 Android Browser Notifications

The earlier Android Chrome notification issue was addressed by PR #150. The implementation uses a service worker for Android-compatible notification display and provides an immediate test-notification control.

## 6. Known Limitations

- The deployed Render Free environment has no guaranteed persistent storage. Data may be reset after deployment, server restart, or inactivity-related spin-down.
- Currency conversion uses fixed test rates: USD = 50 TRY and EUR = 56 TRY.
- Forecasts and scenario simulations are estimates, not actual financial transactions.
- The application does not automatically cancel subscriptions.
- Scheduled reminder delivery depends on the configured email and browser notification environment.

## 7. Overall Assessment

The Product Owner validation confirmed successful operation of the main Sprint 3 workflows in the tested environment. The category chart, budget configuration and thresholds, scenario simulator, savings recommendations, predefined subscription selection, calendar, notifications, authentication, account data isolation, and application-level restart behavior passed the reported checks.

The earlier free-trial date display and Android Chrome notification findings were addressed by PR #150. The temporary subscription visibility observation after the Pause action remains documented for follow-up.

The Render Free infrastructure limitation must be distinguished from application-level restart testing and remains a deployment limitation rather than a confirmed application-level validation failure.

## 8. Conclusion

Based on the completed Product Owner test scenarios, the MVP passed the tested Sprint 3 functional workflows.

**Final Validation Status: PASS WITH OBSERVATIONS**

The remaining observation concerns temporary subscription visibility after the Pause action. Render Free storage limitations remain documented and should be considered in release and deployment decisions.

**Prepared by:** Product Owner – Team 5  
**Document:** MVP Validation Report  
**Status:** Final – Product Owner Validation

---

## 9. Sprint 4 Finalization Status – Product Owner Update (16 December 2026)

**Purpose:** This section supplements the Sprint 3 validation record. It does not retroactively change the test results recorded above and does not declare the final release accepted.

### 9.1 Status interpretation

The PASS results in Sections 3–8 are the historical Product Owner observations from the Sprint 3 validation environment. They must not be reused as evidence that the Sprint 4 fixes or the final release candidate have been validated. Final acceptance requires retesting the exact release-candidate commit and recording the environment and evidence.

### 9.2 Outstanding QA defects

GitHub was checked on 16 December 2026. The following issues remained **OPEN** at the time of this update:

| Issue | Priority | Finding | Final acceptance evidence required | State on 16 Dec 2026 |
|---|---:|---|---|---|
| #155 | P2 | An asynchronous notification error can still leave a success message visible. | Reproduce delayed notification failure; verify failure feedback replaces success and add/preserve regression coverage. | OPEN |
| #156 | P3 | Dismissing the browser permission prompt is reported as blocked although permission remains `default`. | Verify `default` (dismissed/retryable) separately from `denied` (site settings guidance). | OPEN |
| #160 | P2 | Concurrent tabs can submit duplicate reminder notification requests. | Reproduce with two tabs in one browser profile; verify one effective submission and retry after a failed attempt. | OPEN |
| #161 | P2 | Mobile notification success text has a measured contrast ratio of 4.24:1, below the WCAG AA 4.5:1 minimum. | Re-run contrast and axe checks on the affected mobile state; require at least 4.5:1 and zero relevant violations. | OPEN |

The four defects are grouped under GitHub issue [#163](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/163), which also remained **OPEN**. No issue is described as fixed until its GitHub state is closed, a linked fix is present in the release candidate, and independent QA evidence is recorded.

### 9.3 Other final-release validation gates

| Area | Evidence available as of 16 Dec 2026 | Final status |
|---|---|---|
| Password reset | PR #139 documents the end-to-end implementation and automated verification, including single-use, time-limited tokens and invalidation of older sessions. | Implementation reported; final-candidate live/demo rehearsal pending. |
| Stale session after account/database loss | PR #147 documents a change to reject a session whose account no longer exists and return 401. | Fix merged; production storage durability is not established by this behavior. |
| Android browser notifications and first-charge display | PR #150 documents service-worker fallback for Android Chrome and the First charge display during a free trial. | Sprint 3 fix merged; Sprint 4 notification defects #155/#156/#160/#161 remain separate and open. |
| Application / integration / E2E final reports | GitHub issues #166 and #167 track formal integration and E2E reports. | Pending QA evidence and report completion. |
| Live Render validation | The Sprint 3 release notes document that the Render Free deployment has no guaranteed persistent storage and may reset data after restart, deployment, or spin-down. | Must be checked on the exact final deployment; do not promise durable cloud persistence. |
| Docker fallback | Jury demo script requires a clean-checkout Docker rehearsal on the same release-candidate commit. | Pending engineering/PO rehearsal. |
| Jury demo | Draft script is stored at `docs/sprint-4/Jury-Product-Demo-Script.md`. | Draft exists; exact UI path and all demo steps remain to be rehearsed. |

### 9.4 Documentation and CI checkpoint

The following documentation commits were present in the repository history on 16 December 2026:

- `0fff748` – Sprint 4 final MVP requirements added to the SRS.
- `9f2783b` – Product backlog aligned with the final MVP scope.
- `07731e7` – Jury product demo script draft added.

For commit `07731e7dc3da897cd78c37debb20dca5df5262f8`, the GitHub Actions runs reported **Contract CI: success, App CI: success, and E2E smoke: success**. This is a documentation commit and these CI results do not constitute a fresh manual validation of the final UI, the four open notification defects, Render persistence, or the Docker demo.

### 9.5 Final acceptance checklist

- [ ] #155, #156, #160, and #161 are fixed, independently retested, and closed in GitHub.
- [ ] Regression tests for the four notification defects pass on the final candidate.
- [ ] WCAG AA contrast is at least 4.5:1 for the affected success message; axe reports zero relevant violations.
- [ ] Formal integration test report (#166) is completed and linked.
- [ ] Formal E2E test report (#167) is completed and linked.
- [ ] Password-reset request, link, token expiry/reuse, new-password login, and old-password rejection are rehearsed on the final candidate.
- [ ] Live Render behavior and storage limitations are checked and accurately disclosed.
- [ ] Docker Compose fallback starts from a clean checkout of the same release-candidate commit.
- [ ] The jury demo script is rehearsed end-to-end using a synthetic account and non-sensitive sample data.
- [ ] The final validation report, SRS, backlog, demo script, and submission package all identify the same release-candidate commit.

**Overall Sprint 4 Final Validation Status: NOT YET ACCEPTED – OPEN DEFECTS AND FINAL-CANDIDATE REHEARSAL PENDING.**

**Prepared by:** Berrin Şule Güneş – Product Owner, Team 5  
**Update date:** 16 December 2026  
**Status:** Product Owner status update – pending engineering fixes, independent QA, and final rehearsal


---

## 10. Sprint 4 PO addendum — 18 December 2026

**Purpose:** Preserve the 13 December Sprint 3 validation as a historical record while documenting subsequent Sprint 4 engineering and QA evidence. This addendum does not retroactively convert the Sprint 3 report into a final-release acceptance.

### 10.1 Merged fixes and QA evidence

| Area | Evidence reported by the team | PO interpretation |
|---|---|---|
| Notification async failure / permission / duplicate reminder / contrast (#155, #156, #160, #161) | Fix PRs #173–#176 merged; independent QA approvals recorded. | Code changes and desktop/emulation QA are positive. Keep linked issues and parent #163 open until the final release candidate is verified and issue closure is confirmed. |
| Quick Start Saved contrast (#182) | PR #185 merged; reported contrast 7.68:1. | Fix merged; retain as verified code change, subject to final candidate regression. |
| Dialog semantics (#183) | PR #186 merged; QA reported axe with zero violations for the corrected dialogs. | Fix merged; final accessibility suite still needs to run against one release candidate. |
| Budget-dialog E2E wait (#189) | PR #189 merged. QA reports five positive E2E runs (285/285 aggregate assertion checks), controlled 900 ms, 1.5 s and 5 s delays, negative API rejection test passed, and all 57 original assertions preserved. Merge-following E2E #95, Contract CI #371, App CI #175 and Compose smoke #9 were reported successful. | The fixed-wait test flake is addressed. These runs are evidence for PR #189's candidate, not a substitute for the final integrated release run. |
| Quick Start singular/plural wording (#187/#188) | PR #188 remains open in the latest repository check. | P3 wording improvement; include only after merge and regression verification. |

### 10.2 Current quality evidence and limits

The team reported a combined frontend candidate with:
- Frontend Vitest: 277/277 passed.
- Chromium E2E smoke: 57/57 passed.
- Production build: passed.
- Frontend coverage (historical pre-#178 candidate, Vitest 2.1.9): statements 97.53%, branches 90.34%, functions 89.10%, lines 97.53%. These are not the current post-#178 measurements. The current develop baseline after #178 uses Vitest 5.1.2 and reports statements 90.58%, branches 86.57%, functions 91.31%, lines 94.23%; use these version-labelled figures for current develop evidence and rerun on the final integrated release candidate.
- Accessibility (historical candidate): zero axe violations were detected in 48 targeted scans. However, 152 axe node observations remained incomplete/inconclusive; supplemental pixel sampling met the numerical 4.5:1 threshold but does not convert those axe observations into passes. Accessibility acceptance remains INCOMPLETE; physical Android remains NOT VERIFIED.

These are team-reported results for the combined candidate. The PO must not represent them as final-release results until the exact integrated release-candidate SHA, commands, artifacts, and test reports are linked. Backend QA separately reported 348/348 tests passing; the formal integration report must document the matching candidate SHA and persistence evidence.

### 10.3 Remaining release gates

| Gate | Owner / tracker | Status at this addendum |
|---|---|---|
| Formal integration report, backend/API/DB/contract and persistence evidence | Baran / Ece, #166 and draft PR #180 | Draft exists; final-candidate rerun and Docker restart-persistence proof remain required. |
| Formal E2E report and evidence package | Pelin / Furkan, #167 and draft PR #184 | Draft exists; update after merged fixes, include final SHA, device matrix and evidence. |
| SonarCloud analysis and technical-debt report | Mona / team, #165 / PR #181 | PR #181 open. Furkan's review requested changes to the PNG exclusion property and workflow branch trigger. The dashboard was reported as “Not analyzed”; require a fresh analysis and Quality Gate on the integrated revision. |
| Development-tool dependency updates | Furkan / Mona, PR #178 | Merged into develop at `07e5d12f8029242cc1de39c4efc219cd8ac14fad`; six post-merge checks passed. |
| Quick Start singular/plural copy | Furkan, PR #188 / issue #187 | Independent QA approved; five checks green; PR remains open pending integration. |
| Physical Android notification verification | Engineering / QA / PO | Not yet evidenced on a physical device. Desktop Chromium and emulation do not count as physical-device verification. |
| Live deployment and durable storage | Mona / Engineering | Must be checked on the exact release candidate; Render Free limitations remain disclosed. |
| Clean Docker Compose rehearsal | Engineering / PO | Pending on the exact release candidate; verify ports, health checks, database volume and mail catcher. |
| Final jury demo rehearsal | PO with team | Draft script exists; not yet rehearsed end-to-end. |

### 10.4 PO acceptance decision

**Decision: NOT YET ACCEPTED FOR FINAL RELEASE.**

The team has made substantial progress: core Sprint 4 fixes are merged, the budget-dialog smoke timing fix is independently tested, and the reported frontend test/coverage results are strong. Final acceptance remains conditional on:
1. One identified release-candidate SHA containing all accepted PRs.
2. Final integration and E2E reports with linked CI artifacts and matching SHA.
3. A fresh SonarCloud analysis and documented Quality Gate.
4. Physical Android verification or an explicitly accepted limitation.
5. Docker clean-checkout and live-deployment rehearsal, including persistence and password-reset email path.
6. PO end-to-end jury-demo rehearsal and final document consistency.

**Prepared by:** Berrin Şule Güneş — Product Owner, Team 5  
**Status:** PO addendum draft — team evidence incorporated; final release verification pending.


### 10.5 Accessibility evidence clarification — 18 December 2026

A more detailed review of the draft E2E evidence in PR #184 qualifies the earlier summary of contrast results:
- The report records zero detected axe violations across 48 targeted scans, but explicitly classifies 152 axe node observations as **incomplete/inconclusive**, not passed.
- Separate pixel-sampling checks report rendered contrast ratios above 4.5:1 for the sampled Quick Start and Reminders success text.
- Therefore, the earlier aggregate phrase “152/152 additional contrast checks passed” must **not** be used as the accessibility acceptance claim. The correct status is: targeted axe scans detected zero violations; 152 node observations remain incomplete; separate pixel samples passed; physical Android remains unverified.
- Final accessibility acceptance requires resolving or justifying the incomplete observations, re-running the affected checks on the integrated release candidate, and recording physical Android results or an explicitly accepted scope limitation.

This clarification supersedes any shorter summary in this addendum that could be read as treating all 152 observations as completed passing checks.


### 19 December 2026 — PO evidence clarification

- PR #178 is merged into develop at 07e5d12; its six post-merge checks passed. The earlier statement that #178 was open is historical and superseded.
- PR #188 has independent QA approval and five successful checks; the approval covers only the Quick Start singular/plural copy change.
- The pre-#178 coverage figures above are explicitly historical (Vitest 2.1.9). Post-#178 develop measurements use Vitest 5.1.2: 90.58% statements, 86.57% branches, 91.31% functions and 94.23% lines. These figures must not be blended with the older run; final integrated-candidate coverage still needs rerunning.
- PR #194 addresses #193 reflow and PR #195 addresses the additional #160 account-switch scenario. Both have six successful CI checks but await Pelin's independent QA review; neither is merged.
- Windows Narrator remains PARTIAL / NOT VERIFIED, 152 axe observations remain inconclusive, and physical Android notification delivery remains NOT VERIFIED. These are not acceptance passes.


### Coverage clarification — frontend and backend are separate suites (19 December 2026)

The post-#178 figures below refer to two different test suites, both using Vitest 5.1.2. They must not be compared as if they were competing measurements of one suite:

- **Frontend (E2E report, develop 07e5d12):** statements 90.58%, branches 86.57%, functions 91.31%, lines 94.23%.
- **Backend (Integration report / App CI #185, develop 07e5d12):** statements 98.14%, branches 95.20%, functions 96.93%, lines 99.75%; 348/348 backend tests passed.

Both sets are current-develop candidate evidence only. The final integrated release-candidate SHA still requires separate frontend and backend reruns and matching CI artifacts.
