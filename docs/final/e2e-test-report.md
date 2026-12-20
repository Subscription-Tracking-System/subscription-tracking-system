# Sprint 4 · Automated frontend E2E test report

**20 December 2026 · Integrated develop · Ready for review**

[PO request](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#issuecomment-7874028163) · Candidate [`98093f347c820b0c231f297715200a120cc7fc19`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/98093f347c820b0c231f297715200a120cc7fc19) includes #195 (`2f6a18e`) and #194 (`98093f3`). Both reviewed heads are ancestors. QA revision `7fac3a1`. This run supersedes the pre-integration failures and the isolated pair for candidate assessment.

Both production builds passed. GitHub CI passed 6/6. Local results were 286/286 Vitest, 59/59 smoke and 8/8 EN/TR functional checks. V8 measured 92.63% lines, 88.83% statements, 85.85% branches, 89.31% functions. All exceed 50% and miss the 95% target.

#160 passed 10/10 switches, 5/5 same-account controls, 3/3 instrumented switches and both commit probes. #193 passed 16/16 empty and 16/16 populated views. Axe reported zero violations and 152 incomplete observations in 48 views. All 182 separate contrast samples met 4.5:1 (minimum 4.6385:1). All 152 observations remain inconclusive.

## Accepted limitations

[Release-owner decision](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#pullrequestreview-6431123011) · The wording below records Meriç’s decision for the 21 December freeze. The [submission record](../../SUBMISSION_INFO) documents the staging result and production limitation. Sprint 4 release notes remain unverified by QA.

| Release scope | Disposition |
|---|---|
| Physical Android OS banner | Local USB delivery and tap PASS on Redmi 13C. Staging OS banner NOT VERIFIED. |
| Password reset / #167 | Staging PASS per [Mona's manual test](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#issuecomment-7892540556) on 20 December. Brevo delivered the link, reset succeeded, the new password worked twice and the old password was rejected. Production remains NOT VERIFIED with the accepted Brevo SMTP limitation and Docker/Mailpit demo fallback. |
| axe | 152 Category C observations remain unverified. Accepted as a documented limitation. Zero detected violations and 182 supplemental measurements do not establish WCAG conformance. |
| Windows Narrator | PARTIAL / NOT VERIFIED. Only the earlier Quick Start heading was confirmed. Independent retesting was not completed before freeze. No screen-reader conformance is claimed. |

[20 December staging checks and permission evidence](evidence/167/staging-dec20/README.md) cover the authorized follow-up. [Local Redmi USB](evidence/167/redmi-local/README.md) and [local SMTP capture](evidence/167/dec20-local/README.md) remain supplemental evidence only. Neither establishes a deployed result. #188 is deferred as a post-release P3 Quick Start wording change outside the verified candidate.

[Integrated evidence](evidence/167/dec20/README.md) · [Coverage](frontend-coverage.md) · [Traceability](../sprint-3/FRONTEND_RTM.md#integrated-frontend-qa--20-december)

## Integrated acceptance status

[Environment and acceptance update](evidence/167/dec20-local/README.md) · Local SMTP capture, reset link and fresh sign-in passed on 98093f3. The release limitations above govern deployed verification.

[PO follow-up](evidence/167/dec20-review/README.md) · [152 selector and view dispositions](evidence/167/dec20-review/axe-disposition.csv) · All remain category C, still unverified.

| Gate | Candidate evidence | Remaining action |
|---|---|---|
| #163 | [#155 and #156](evidence/167/dec20/functional.txt), [#160](evidence/167/dec20/controls.txt) and [#161](evidence/167/dec20/contrast.csv) passed in scope | Closed with evidence: [#155](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/155#issuecomment-7884187990), [#156](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/156#issuecomment-7884188604), [#160](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/160#issuecomment-7884189236), [#161](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/161#issuecomment-7884189872). [163 owner confirmation](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/163#issuecomment-7888102367) · [PO confirmation](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/163#issuecomment-7888524344) · [Aggregate #163 closed](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/163) |
| #193 | [Empty](evidence/167/dec20/reflow-results.json) and [populated](evidence/167/dec20/populated.json) passed | [Tab and Shift+Tab](evidence/167/dec20-review/header.csv) passed 128/128 each, dialog focus returned 48/48. [Furkan’s focus-order decision](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/193#issuecomment-7888081202) confirms logical order. #193 closed per [PO acceptance](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/193#issuecomment-7888523855). Both earlier behaviors are non-blocking |
| #167 | [Smoke](evidence/167/dec20/smoke.txt), [V8](evidence/167/dec20/coverage.json), [axe](evidence/167/dec20/summary.json) | Link the merged report and evidence in the final submission after #184 merges |
| Release | [Public services and CI](evidence/167/dec20/external.json) | Confirm final disclosures and green required CI on the final release candidate before tagging |

## Historical runs through 19 December

The following sections 1–14 retain the earlier scope, environments and results. Their pending actions and defect outcomes refer to the dated runs.

**DRAFT · 19 December 2026 · Full workflow on develop · HOLD**

[Responsibility audit, reviews and deployment check](evidence/167/dec19-audit/README.md) · [Current acceptance table](#15-final-acceptance-criteria)

Verified `07e5d12f8029242cc1de39c4efc219cd8ac14fad` with QA `96c942e1c4e4e0750976cda4fe46abf346bd41e7`. At verification GitHub still reported #194 and #195 open. The tree lacks both fixes. This run measures pre-integration develop. The earlier local pair remains separate.

Both production builds, 277/277 Vitest cases, 57/57 smoke checks and 8/8 functional checks passed. #160 reproduced in 4/10 ordinary switch trials. Same-account controls passed 5/5 and instrumented switches passed 2/3. The baseline lacks the shared IndexedDB store and failed both commit probes. #193 reproduced in 16/16 reflow cases. Across 48 views axe reported 0 violations and 152 incomplete observations. All 182 fresh contrast samples (152 flagged observations and 30 additional success-text samples) met 4.5:1 with a minimum of 4.6385:1. The incomplete axe records remain open.

[Run and gate evidence](evidence/167/dec19-develop/README.md) · [Coverage](frontend-coverage.md) · [RTM](../sprint-3/FRONTEND_RTM.md)

Keep #184 draft. Re-fetch develop after integration, confirm both fixes in the tree and run the full workflow on that exact SHA. Recheck CI and closeout evidence for #155, #156, #160 and #161 under #163, and #193 separately. #167 requires the final report to be merged and linked. No freeze lift or acceptance was requested.

The [PO decision](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#issuecomment-7863247047) requires independent manual screen-reader retesting or explicit release-owner approval and disclosure of the limitation. Physical Android is unverified. Live deployment verification still requires authorization. #181 merged at `8e54689` with identical application sources and [6/6 checks passing](evidence/167/dec19-audit/post181-ci.json). The full run remains attributed to `07e5d12`. Final main SonarCloud evidence remains pending. [#188](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/188#issuecomment-7838834943) is a deferrable copy change.

## 19 December · Isolated fix candidate

[Selected evidence and reproduction](evidence/167/dec19/README.md) · [Coverage](frontend-coverage.md) · [RTM](../sprint-3/FRONTEND_RTM.md)

The isolated #194 + #195 candidate `63dd7b7` passed production builds, 286/286 frontend tests, 59/59 smoke checks and 16/16 reflow cases. The original controls timed out when tab A won. The corrected #160 workflow detected duplicates in 7/10 baseline trials and passed 10/10 on the pair, plus five same-account controls, three instrumented switches and two transaction probes. No integrated release result is claimed. Android, Narrator and the 152 prior incomplete axe observations remain open.

## 18 December baseline and historical runs

**DRAFT — FINAL VERIFICATION PENDING**

Independent QA · 18 December 2026 · [Report task #167](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167) · [Deferred defects #163](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/163)

## 1. Executive Summary

[Handover and gates](handover.md) · [Coverage](frontend-coverage.md) · [RTM](../sprint-3/FRONTEND_RTM.md) · [Contributions](../../CONTRIBUTIONS.md#sprint-4)

**18 December 2026 · Integrated develop `07e5d12f8029242cc1de39c4efc219cd8ac14fad` · HOLD.** This is the only current candidate in this update. Release SHA and freeze lift remain unconfirmed. [Integrated evidence](evidence/167/07e5d12/README.md) supersedes all historical results below. Backend and frontend builds passed, Vitest 277/277 and smoke 57/57 passed. The supplemental browser run timed out on S4-D160. Focused follow-up found duplicate requests in 8/10 account switches. Accessibility remains incomplete and physical Android is NOT VERIFIED.

**Historical six-fix local candidate, six PRs.** All 277 Vitest cases and 57 Chromium checks passed. The production build passed. The two success messages cleared 4.5:1 in all sampled views. No violations were detected in 48 targeted axe scans. Accessibility acceptance remains **INCOMPLETE**. Physical Android is **NOT VERIFIED**. There is no release SHA.

**Historical baseline, four PRs.** The local combined candidate passed **57/57 Chromium smoke checks**, **269/269 Vitest cases** and the production build. The original mobile notification message met the contrast threshold in pixel measurements. **Release acceptance is pending.** That build had insufficient contrast in a partially saved row, and the Reminders form used an invalid dialog role. The later candidate adds #185 and #186. The verified candidate has no release SHA.

## 2. Test Objectives and Scope

Verify core subscription journeys, localized feedback, notification delivery attempts, recovery, cross-tab deduplication, trial billing and the two uses of the shared success style. Compare each fix with develop, then check their interaction. The evidence covers a local production build with synthetic data. Device-level delivery, live mail and final deployment verification remain outside these results.

## 3. Test Environment

The [19 December develop run](evidence/167/dec19-develop/environment.json) used Windows 11, Node 22.17.0, Python 3.12.10, Vite 8.4.4, Vitest and V8 coverage 5.1.2, Chromium 160.0.8195.19 and axe-core 4.11.1. Each browser stage used a fresh loopback server and isolated SQLite database.

### Historical four-PR environment

| Component | Recorded configuration |
|---|---|
| Host and runtime | Windows, portable Node.js 22.17.0, Python 3.12 |
| Frontend | React, TypeScript, Vite 5.4.21 production bundle |
| Backend | Local Express, separate SQLite files and synthetic accounts per worktree, scheduler and outbound SMTP disabled |
| Tools | Playwright 1.66.0, Vitest 2.1.9 with V8, axe-core 4.11.1, Pillow 13.0.0 |
| Origins | Loopback ports 9100–9105 for develop, #173 through #176 and the combined candidate respectively |

## 4. Test Methodology and Tools

QA reproduced each defect on develop before testing detached PR worktrees. The team applied only the four frontend diffs to a separate copy in ascending PR order. The patches applied without conflicts. The smoke suite used the real API and database. The notification tests combined browser permissions, controlled permission responses, worker faults, trusted Chromium events and Chrome worker acceptance. A successful API call establishes submission only. The tests counted calls per reminder and day across tabs before and after recovery.

QA checked visible documents with axe and evaluated individual success messages separately. Pixel checks compared the foreground with the background captured under transparent text. In the Chromium matrix the comparison used changed pixels under the text. Quick Start estimates include the completed row's opacity. The axe findings remain independent of those estimates.

## 5. Tested Versions and Commit Traceability

| Source | Tested SHA | GitHub status at review |
|---|---|---|
| develop | ee80a47 | Original defects reproduced |
| [#173](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/173#pullrequestreview-6388942567) | cc50b59 | Open, independent approval |
| [#174](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/174#pullrequestreview-6388943474) | e2dd2d3 | Open, independent approval |
| [#175](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/175#pullrequestreview-6388944347) | aa35231 | Open, independent approval |
| [#176](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/176#pullrequestreview-6388972573) | 9996ca9 | Initially commented, subsequently approved for #161 |
| Local combined candidate | ee80a47 plus the four frontend diffs | Nine frontend files, no merge commit |

[Historical six-fix source revisions and file hashes](evidence/167/six-inputs.json) identify the six-PR candidate. It adds #185 (7015748) and #186 (2ef1bf7) to the four revisions above. The test origin for combined smoke was port 9412. All six fixes received independent QA approval. The QA branch includes evidence, tests and E2E workflow changes.

[Full object IDs](evidence/167/commits.txt) matched the refreshed GitHub heads. The approvals apply to the respective revisions. The original tables below describe the historical four-PR build. Historical six-fix results are labeled separately. CI on this documentation branch does not reconstruct the four PRs.

## 6. Functional E2E Test Cases and Results

**Historical six-fix.** [57/57 Chromium checks](evidence/167/six-smoke.txt) passed in the same assertion order. Targeted checks are separate.

The [57 individual checks](evidence/167/smoke.csv) follow the order in [smoke_test.py](../../src/frontend/e2e/smoke_test.py). Each ID represents an assertion within a shared journey.

| IDs | Expected behavior and observed outcome | Result |
|---|---|---|
| S4-E01–05 | Sign-up starts a session, wrong credentials fail, fresh state and authorization/language headers match | 5/5 |
| S4-E06–09 | Two active subscriptions produce TRY 899.50, USD 17.99 and EUR 16.06 | 4/4 |
| S4-E10–17 | Invalid fields receive focus, duplicate names fail and a language switch preserves values and localizes the error | 8/8 |
| S4-E18–26 | Keyboard focus stays in the dialog, Escape restores focus and Turkish persists across reload | 9/9 |
| S4-E27–36 | Editing, pausing, resuming, cancelling and deleting recalculate totals and restore focus | 10/10 |
| S4-E37–45 | Catalog presets, trial badge, totals, categories, forecast and payment/trial reminders match fixtures | 9/9 |
| S4-E46–52 | Suggestions, budget thresholds, calendar and non-persistent simulation produce the expected results | 7/7 |
| S4-E53–57 | Settings persist, test mail request is accepted, 390 px has no horizontal overflow and no unexpected browser errors occur | 5/5 |

[Mobile list screenshot](evidence/167/13-mobile-list.png) · [Production build output](evidence/167/build.txt)

## 7. Frontend Unit and Component Test Results

**Historical six-fix.** [277/277 across 21 suites](evidence/167/six-suites.txt), including five Quick Start and three dialog tests. The jsdom canvas warning did not fail the run. The production build passed.

**19/19 files, 269/269 cases passed** in 77.40 seconds with coverage enabled and file parallelism disabled. [Counts by suite](evidence/167/vitest.txt) include 17 tests added by the four PRs, 21 existing notification tests and five first-charge cases. Targeted runs overlap the full suite. The [opt-in QA drafts](regression-drafts/README.md) contribute no cases to either headline count. Their trial exited with code 1 because of failed and incomplete accessibility checks. The drafts run outside CI.

## 8. Sprint 4 Bug Regression Matrix

On develop `07e5d12`, [EN/TR checks](evidence/167/dec19-develop/functional.txt) passed for #155 stale success handling, #156 dismissal and retry, #182 selective retry and #183 form persistence. Across 24 views per message, the [success-text samples](evidence/167/dec19-develop/contrast.csv) reached minima of 4.7684:1 for #161 Reminders and 7.6837:1 for #182 Quick Start. Both minima occurred at 393 CSS px. The [switch trace](evidence/167/dec19-develop/account-switch.txt) shows duplicate worker requests in trials 1, 2, 3 and 9. Visible OS banners cannot be inferred from request counts.

**Historical six-fix.** [Notification checks](evidence/167/six-notifications.json) covered delayed failure, stale events, dismissal, retries, tab closure, recovery, same-day suppression and the first paid date. [S4-D182 and S4-D183](evidence/167/six-draft.txt) verified retry isolation and settings persistence. Both prior failures below are historical.

| ID | Requirement and expected result | Observed result |
|---|---|---|
| S4-R155 | A late native error must replace success. An older attempt must leave newer feedback intact. | PASS. Chromium emitted a trusted error after construction. The candidate replaced stale success. Controlled EN/TR attempts preserved the latest result. |
| S4-R156 | A dismissed prompt must allow retry. Only denied permission should display blocking instructions. | PASS. Controlled dismissal sent nothing, the second request succeeded and actual denied permission disabled the checkbox and hid the button. |
| S4-R160 | Submit once per reminder/day across tabs with Web Locks. Keep different items and accounts independent. | PASS. Two and three tabs made one call per item. Three items across three Chrome tabs fell from nine accepted calls on develop to three. A reopened tab could retry after the lock holder closed. |
| [S4-D160B](evidence/167/open-tabs.csv) | Switch A → B → A with all tabs open. Retry only the rejected item. | In both trials develop accepted six calls for three items (FAIL). PR #175 and the combined candidate each accepted three (PASS in both trials). A fourth tab added zero calls on every build. This controlled worker experiment is outside the suite totals. |
| S4-R154 | Rejected worker deliveries must remain retryable the same day. Successful ones must be suppressed on reload. | PASS. Three rejections left zero markers, recovery created three and the next run submitted zero calls. |
| S4-R161 | Notification success text must reach 4.5:1 on mobile. | Pixel threshold met. Minimum 4.768:1. Fourteen target checks remain incomplete in axe. |
| S4-R150 | Show the first paid renewal after a trial in EN/TR. | PASS. The 25 December renewal fell within the trial ending 31 December. Both languages displayed 25 January 2027. |
| S4-A182 | Retain readable saved text after partial Quick Start success. | FAIL. 3.76:1 on white. |
| S4-A183 | Use valid dialog semantics. | FAIL. Invalid role on the notification form in all 24 configurations. |

[Browser observations](evidence/167/browser.json) · [Requirement and defect mapping](evidence/167/regression.csv)

## 9. Browser and Device Compatibility Matrix

| Browser / device | Configuration | Verification |
|---|---|---|
| Chromium 160.0.8195.19 headless | Desktop 1366×768 and 390 px responsive smoke | 57 checks passed across the journey |
| Chromium 160 headless | Desktop notification constructor | Trusted error event confirmed with a controlled stale permission read |
| Chromium 160 headless | Pixel 5 emulation resized to 393×851, 768×1024 and 1366×768 | EN/TR, light/dark, glass/solid. Accessibility findings in section 10. Tablet and desktop widths retained the emulated context. |
| Chrome 159.0.8154.59 headless | Pixel 5 emulation at 393×727 | Actual worker acceptance, multi-tab delivery and baseline contrast reproduced |
| Physical Android | No hardware run | **NOT VERIFIED** |
| Safari, Firefox and physical tablets | No runs | NOT VERIFIED |

## 10. Accessibility and WCAG AA Results

**07e5d12** Automated EN/TR keyboard and focus checks passed for Reminders. Native Chrome zoom exposed page overflow at 400%. Manual keyboard and screen-reader coverage remains partial. See [desktop and zoom observations](evidence/167/07e5d12/README.md#desktop-follow-up). All 152 contrast observations remain inconclusive.

**Windows Narrator · PARTIAL / NOT VERIFIED** — 18 December 2026, English local production build `07e5d12f8029242cc1de39c4efc219cd8ac14fad`, Windows and Chrome 159. The tester confirmed hearing “Which services do you pay for?” in Quick Start. The dialog role announcement was not confirmed. This does not establish that Narrator omitted it. The session ended without confirmation of the other prompts, validation and success messages, Budget, Notifications or focus behavior. Ten local screenshots document visual states only. No audio was recorded.

[PO scope decision or independent retest requested](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167#issuecomment-7850491411). Pending. Use the [manual checklist](evidence/167/reflow-07e5d12/narrator.md) for follow-up. Keep automated outcomes separate.

[Contrast review queue](evidence/167/contrast-review-07e5d12.csv) matches all 152 unique view and selector pairs to the geometry records. Of these, 18 success messages have separate pixel samples, 48 are Quick Start currency or billing cycle selects, and 86 are other text observations. No axe classification changed.

**Automated contrast follow-up, 18 December.** [Pixel measurements](evidence/167/contrast-samples-07e5d12.csv) cover the 152 distinct view/selector pairs in the 48 scans. We reused 18 matching success samples from the same SHA and sampled the other 134 in Chromium using the same locale, viewport, theme, surface and UI state. No human visual measurement or screen-reader inference is included. The minimum ratios were 4.7684:1 for the 18 success observations, 15.645:1 for 48 enabled selects and 4.6385:1 for the remaining 86. Lowest was the Reminders help text in English, 393 px, light glass, foreground RGB (81,80,110) on sampled RGB (200,200,208).

The [probe](regression-drafts/contrast.py) reads computed opaque foreground color, takes element screenshots with and without text fill, and uses the least favorable background at pixels changing by more than 30 channel levels. The separate 4.5:1 numerical screen was met in every sample. Gradient shifts, native rendering, untested states and the pixel-selection threshold limit inference. The axe engine still reported 152 incomplete observations. Retain them for reviewer disposition with the measured evidence.

**New harness checks on the known defective build.** [Five same-account controls](evidence/167/retest-check-07e5d12/controls.txt) passed. Of three new instrumented switches, two duplicated and one timed out. These are separate from the original 8/10 and 2/3 evidence. [Reflow](evidence/167/retest-check-07e5d12/reflow.csv) reproduced overflow in 16/16 views. Neither finding is cleared.

**Historical six-fix.** [48 targeted scans](evidence/167/six-matrix.csv) detected zero violations. Quick Start measured at least 7.684:1 (20 axe passes, four incomplete). Reminders measured at least 4.768:1 (10 passes, 14 incomplete). Both dialog rules passed in 24/24 configurations. [Focus and keyboard results](evidence/167/six-dialogs.json) cover four dialog flows in both languages.

[All 152 incomplete node observations](evidence/167/six-incomplete.csv) retain their original axe classification. Separate rendered text samples met 4.5:1, with a minimum of 4.6385:1 across all sampled labels and controls. Sampling cannot rule out clipping, occlusion or platform-specific rendering. Accessibility remains INCOMPLETE.

**Historical four-PR results**

The target was **4.5:1** for 13.5 px bold text under WCAG AA 1.4.3. Chrome reproduced **4.24:1** on develop with three subscriptions at 393 px. On the combined candidate that same axe check was incomplete. The Chrome background pixel minimum was 4.9296:1 in that case. The separate Chromium notification matrix minimum was **4.768:1** in light glass mode.

| Success message · 24 configurations each | Axe pass | Axe fail | Axe incomplete |
|---|---:|---:|---:|
| Reminders | 10 | 0 | 14 |
| Quick Start partial success | 7 | 7 | 10 |

Across the 48 whole-document scans, 31 had a violation and all 48 had at least one incomplete result. These counts can overlap. The Reminders form failed `aria-allowed-role` in 24/24 scans. Quick Start's completed row has opacity 0.7. At 393 px in English light solid mode, effective #518f7e on white measured 3.76:1, compared with 3.09:1 on develop. No incomplete result counts as a pass.

[Configuration-level results](evidence/167/accessibility.csv) · [Selected axe output](evidence/167/axe.json) · [Partial success screenshot](evidence/167/quick-en-393-light-solid.png)

## 11. Frontend Code Coverage

**19 December develop 07e5d12** [V8 totals](evidence/167/dec19-develop/coverage.json) after #178 upgraded Vitest and coverage-v8 from 2 to 5. Denominators changed. All clear 50%, none reach 95%.

| Metric | Covered / total | Percent |
|---|---:|---:|
| Statements | 1992 / 2199 | 90.58% |
| Lines | 1470 / 1560 | 94.23% |
| Branches | 1341 / 1549 | 86.57% |
| Functions | 620 / 679 | 91.31% |


**Historical six-fix [V8 summary](evidence/167/six-coverage.json).** Statements and lines 3,091/3,169 (97.53%), branches 1,610/1,782 (90.34%), functions 368/413 (89.10%). Branches and functions remain below the 95% target.

**Historical four-fix candidate**

| V8 metric | Covered / total | Candidate | 95% target |
|---|---:|---:|---|
| Statements | 3,085 / 3,163 | 97.53% | Met |
| Branches | 1,613 / 1,783 | 90.46% | Below |
| Functions | 368 / 413 | 89.10% | Below |
| Lines | 3,085 / 3,163 | 97.53% | Met |

All four candidate metrics exceed the 50% floor in #167. [V8 totals](evidence/167/coverage.json) exclude browser smoke and subsequent QA drafts.

## 12. Defect Summary and GitHub Traceability

The independent retests are recorded on [#155](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/155#issuecomment-7884187990), [#156](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/156#issuecomment-7884188604), [#160](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/160#issuecomment-7884189236) and [#161](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/161#issuecomment-7884189872). **Current integrated-candidate status (20 December 2026): all four linked issues are closed** following independent QA on candidate `98093f347c820b0c231f297715200a120cc7fc19` (closures recorded at 09:26 UTC). The aggregate tracking issue [#163](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/163) remains open pending its overall release-level closeout; in particular, the 152 incomplete axe observations and their manual disposition remain unresolved. The historical 18–19 December snapshots below retain their original issue states and are not current status. [P2 #182](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/182) and [P3 #183](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/183) both predate the PRs and remain open. The author clarified that #176 covers the notification message. Independent QA verified [#185](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/185) and [#186](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/186) separately. Merged release verification is pending.

[QA status on #163](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/163#issuecomment-7802302157) · [QA status on #167](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167#issuecomment-7802302828) · [Frontend RTM](../sprint-3/FRONTEND_RTM.md#sprint-4-independent-frontend-qa)

## 13. Evidence and Reproduction Instructions

Follow the [reproduction guide](evidence/167/README.md) to reconstruct the candidate, run the suites and verify the [SHA-256 manifest](evidence/167/SHA256SUMS). The selected files contain aggregate counts, extracted observations and selected screenshots. QA retained the full local archive separately.

## 14. Known Limitations

Prompt dismissal and worker rejection were controlled. The cross-tab guarantee relies on Web Locks. Physical Android, visible OS banners, live SMTP delivery, remaining screen-reader announcements and other browser engines remain unverified. The observed account checks used distinct subscription IDs. The test suite cannot establish exactly-once OS delivery after an accepted request followed by an immediate tab close. Historical dates in the trial fixture need adjustment for future runs.

## 15. Final Acceptance Criteria

See the [integrated acceptance table](#integrated-acceptance-status) for the 20 December candidate.

## 16. QA Conclusion

The integrated functional regression passed. The [accepted limitations](#accepted-limitations) remain unverified. #184 may proceed to review. Final tagging requires green required CI on the final release candidate.
