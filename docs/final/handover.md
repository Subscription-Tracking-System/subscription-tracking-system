# Frontend QA handover · Ready for review

[Release-owner decision](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#pullrequestreview-6431123011) · [Accepted limitations and disclosure status](e2e-test-report.md#accepted-limitations)

The 21 December freeze ends manual Android and preview work. #163 and #193 are closed. Keep #167 open until Meriç merges #184 and the merged evidence is linked in the final submission. The release owner must confirm the disclosures and green required CI before tagging.

## Historical handover · Before the final decision

**20 December 2026 · Integrated develop · DRAFT · HOLD**

[PO request](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#issuecomment-7874028163) · Candidate [`98093f347c820b0c231f297715200a120cc7fc19`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/98093f347c820b0c231f297715200a120cc7fc19) includes #195 (`2f6a18e`) and #194 (`98093f3`). Both reviewed heads are ancestors. QA revision `7fac3a1`. This run supersedes the pre-integration failures and the isolated pair for candidate assessment.

Both production builds passed. GitHub CI passed 6/6. Local results were 286/286 Vitest, 59/59 smoke and 8/8 EN/TR functional checks. V8 measured 92.63% lines, 88.83% statements, 85.85% branches, 89.31% functions. All exceed 50% and miss the 95% target.

#160 passed 10/10 switches, 5/5 same-account controls, 3/3 instrumented switches and both commit probes. #193 passed 16/16 empty and 16/16 populated views. Axe reported zero violations and 152 incomplete observations in 48 views. All 182 separate contrast samples met 4.5:1 (minimum 4.6385:1). Accessibility remains under review.

Narrator remains PARTIAL / NOT VERIFIED. Only the earlier Quick Start heading was confirmed. Independent retest or explicit release-owner approval with disclosure is required. Physical Android remains NOT VERIFIED. Render assets differ from this build and SonarCloud returned NONE. Keep #184 draft and retain the release hold.

[Integrated evidence](evidence/167/dec20/README.md) · [Coverage](frontend-coverage.md) · [Traceability](../sprint-3/FRONTEND_RTM.md#integrated-frontend-qa--20-december)

Keep #163 open until linked closures and #167 until report merge and submission link. Retest only changes affecting the evidence or outstanding manual gates.

## Historical handover · 19 December

[Latest audit](evidence/167/dec19-audit/README.md) · Independent reviews are recorded for #188, #194 and #195. The public Render assets differ from both tested builds. Use the manual checklists only with a verified candidate.

[Run and gate evidence](evidence/167/dec19-develop/README.md)

Keep #184 draft. Re-fetch develop after integration, confirm both fixes in the tree and run the full workflow on that exact SHA. Recheck CI and closeout evidence for #155, #156, #160 and #161 under #163, and #193 separately. #167 requires the final report to be merged and linked. No freeze lift or acceptance was requested.

The [PO decision](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#issuecomment-7863247047) requires independent manual screen-reader retesting or explicit release-owner approval and disclosure of the limitation. Physical Android is unverified. Live deployment verification still requires authorization. #181 needs review and final main SonarCloud Quality Gate evidence. [#188](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/188#issuecomment-7838834943) is a deferrable copy change.

**19 December** · #194 and #195 received independent approval. [Local pair and harness correction](evidence/167/dec19/README.md). The fix SHA request below has been fulfilled. Once both changes are integrated, fetch develop, verify both changes are present and run `python docs/final/qa.py final FULL_SHA` on the exact integrated revision. Keep the draft and release hold pending the remaining gates.

## 18 December handover

**18 December 2026** · Tested develop `07e5d12f8029242cc1de39c4efc219cd8ac14fad`. The [21 December technical target and 24 December acceptance target](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167#issuecomment-7851554350) are internal. Keep [#184](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184) Draft until the gates below are satisfied and the freeze decision is confirmed.

[Report](e2e-test-report.md) · [RTM](../sprint-3/FRONTEND_RTM.md) · [Coverage](frontend-coverage.md) · [Contributions](../../CONTRIBUTIONS.md#sprint-4) · [Evidence](evidence/167/07e5d12/README.md)

## Minimum handover checklist

- [ ] **Furkan → Pelin, by 21 Dec.** Supply fix SHAs for [#160](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/160) and [#193](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/193). Run only the relevant command per changed fix. Review duplicate requests, timeouts, focus, overlap and reflow. Confirm regression coverage in CI and linked issue disposition. Agree whether #188 ships.
- [ ] **PO and team.** Record a [Narrator decision or named verifier](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167#issuecomment-7850491411). Only the Quick Start heading was confirmed. Review [contrast measurements](evidence/167/contrast-samples-07e5d12.csv) alongside the 152 incomplete axe records. Retain any remaining limitations explicitly.
- [ ] **Meriç → Pelin.** Identify the exact integrated candidate. Run final once on that SHA. Check run/RUN.md, CI and all remaining findings. If the SHA changes, keep previous evidence separate and agree the next candidate. Use the new run to update report, RTM and coverage before acceptance.
- [ ] **Mona and device tester.** Following authorization, verify the live SHA, deploy ID, UTC and asset match. Perform [physical Android checks](evidence/167/07e5d12/android.md) or obtain the explicit PO scope decision. [Last confirmed Render deployment](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167#issuecomment-7848384122) was Sprint 3, 4d43809, auto-deploy off. Desktop and emulation cannot establish Android banners.
- [ ] **Meriç and reviewers, target 24 Dec.** Verify CI, issue closures, documented decisions, release scope and freeze status. Only after approval complete the draft review process, merge and link the report and include the checked evidence in the submission. The QA archive alone cannot authorize a release.

## Required versus supplementary

| Source | Responsibility and acceptance |
|---|---|
| [#167](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167) · Pelin | Required final-candidate smoke (57+ checks), regressions, affected-screen axe with zero violations, frontend coverage ≥50%, documented 95% target, scope, environment, matrix, commands, results, screenshots/logs, report, RTM and evidence ZIP. Report must be merged and linked. |
| [#163](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/163) · Furkan owns fixes, Pelin and Baran verify | Required independent verification of #155, #156, #160 and #161. Linked PRs and closure for all four, passing regression CI, coverage floor and axe gate. Mobile success contrast ≥4.5:1. #160 remains unresolved. |
| Additional findings and PO feedback | #193 requires correction and retest. Chrome zoom and numeric contrast support accessibility review. Keep incompletes separate. Android evidence or an approved limitation is a PO condition. Narrator is supplementary to the written #167 criteria and awaits a recorded scope decision. Neither decision can waive unrelated defects. |
| Supporting checks | 95% coverage is a target. Historical latency injection, negative controls, extra device/browser combinations and repeated unchanged reviews need no routine rerun. Repeat when the relevant behavior changes. |
| [#168](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/168), [#170](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/170), [#171](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/171) | Ece owns architecture, Pelin is informed. Personal contribution entries are prepared. Meriç owns release, team packaging and submission. #171 is deferred. |

## One command at a time

Run from this QA branch in PowerShell. Use the prepared Python 3.12 environment, Node 22.17.0, Chrome, Playwright 1.66.0 with Chromium, Pillow 13 and axe-core 4.11.1. The runner locates the existing qa4 tool directories. Elsewhere install those tools, put Node on PATH and set AXE_PATH to axe.min.js.

| Need | Command |
|---|---|
| Existing baseline ZIP, no tests | `python docs/final/qa.py prepare` |
| #160 after integration | `python docs/final/qa.py 160 develop` |
| #193 after integration | `python docs/final/qa.py 193 develop` |
| Both fixes on an agreed develop HEAD | `python docs/final/qa.py final develop` |

For an unmerged fix replace develop with pr-N, where N is the actual trusted **PR number**, or use the locally fetched full 40-character SHA. Prefer the exact agreed SHA for final verification. Branch and PR inputs are fetched then pinned. Before running PR code review its build scripts. Each run keeps a new detached checkout and uses local temporary SQLite, no SMTP and no live writes.

- **160** runs targeted Vitest, ten account-switch trials, five same-account controls and three lock-instrumented trials. Inspect both tabs, retry and per-tag counts. One timeout or duplicate blocks the run. The 700 ms observation window cannot exclude later OS delivery.
- **193** runs refresh tests, EN/TR × light/dark × glass/solid at 320 CSS px and native Chrome 400% from 1280 px, keyboard activation, modal overflow and additional pointer and palette controls. Inspect the new screenshots for visual clipping. Incorrect zoom calibration blocks the result.
- **final** runs both builds, full Vitest coverage, real Chromium smoke, bilingual worker, form and partial-save regressions, 48 axe views, historical geometry checks, new contrast sampling, account-switch, controls and reflow. The runner preserves failures and attempts subsequent independent suites. Exit 1 means failure or interrupted execution, 2 means review required, 0 means the selected automation completed. HOLD remains independent of the exit code.
- **Output** lives in qa4/technical/qa-* with a ZIP, external SHA-256 and internal manifest. Committed docs describe the baseline. Only run/ describes the selected execution. Exclude local account details and raw logs from external circulation until reviewed. The ZIP excludes local databases, credentials, profiles, server logs and private Narrator screenshots.
