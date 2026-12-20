# Integrated frontend evidence

**20 December 2026 · Integrated develop · DRAFT · HOLD**

[PO request](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#issuecomment-7874028163) · Candidate [`98093f347c820b0c231f297715200a120cc7fc19`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/98093f347c820b0c231f297715200a120cc7fc19) includes #195 (`2f6a18e`) and #194 (`98093f3`). Both reviewed heads are ancestors. QA revision `7fac3a1`. This run supersedes the pre-integration failures and the isolated pair for candidate assessment.

Both production builds passed. GitHub CI passed 6/6. Local results were 286/286 Vitest, 59/59 smoke and 8/8 EN/TR functional checks. V8 measured 92.63% lines, 88.83% statements, 85.85% branches, 89.31% functions. All exceed 50% and miss the 95% target.

#160 passed 10/10 switches, 5/5 same-account controls, 3/3 instrumented switches and both commit probes. #193 passed 16/16 empty and 16/16 populated views. Axe reported zero violations and 152 incomplete observations in 48 views. All 182 separate contrast samples met 4.5:1 (minimum 4.6385:1). Accessibility remains under review.

Narrator remains PARTIAL / NOT VERIFIED. Only the earlier Quick Start heading was confirmed. Independent retest or explicit release-owner approval with disclosure is required. Physical Android remains NOT VERIFIED. Render assets differ from this build and SonarCloud returned NONE. Keep #184 draft and retain the release hold.

## Execution

Run `python docs/final/qa.py final 98093f347c820b0c231f297715200a120cc7fc19` from QA commit 7fac3a1. [Environment](environment.json) · [Revision](revision.json) · [Stages](status.json) · [Assets](assets.json) · [Vitest](vitest.txt) · [V8](coverage.json) · [Smoke](smoke.txt). Windows 11, Node 22.17.0, Vitest 5.1.2 and Chromium 160. The jsdom canvas warning appeared during Vitest. Browser checks used isolated production builds and disposable SQLite. The runner returns REVIEW for incomplete axe results. The [local ZIP](archive.sha256) and its internal hashes were verified. Selected evidence follows.

## Independent verification

| Issue | Integrated result |
|---|---|
| #155 / #173 and #156 / #174 | [Late notification error and dismissed prompt](functional.txt) passed in both languages. Notification boundaries were controlled. |
| #160 / #175 / #195 | [Combined requests](account-switch.txt) and [commit ordering](controls.txt) passed. The shared IndexedDB write finishes inside the Web Lock. Acceptance suppressed repeat submission and rejection permitted retry. The 700 ms observation window does not establish OS banner delivery or behavior when storage is unavailable. |
| #161 / #176 | Minimum 4.7684:1 in 24 notification success samples. [Measurements](contrast.csv) supplement the [axe matrix](matrix.txt). Retain all [incomplete observations](summary.json). |
| #182 / #185 and #183 / #186 | Quick Start retry and dialog validation and persistence passed in both locales. |
| #193 / #194 | Header controls wrap. The forecast table retains semantics inside a visually hidden wrapper. [Empty](reflow-results.json) and [populated](populated.json) results show no horizontal overflow, collision or dialog overflow. |

Chrome used 320 × 800 CSS px and native 400% zoom from [1280 × 960](reflow-base.json) across EN/TR, both themes and both surfaces. For the supplemental run use the same reflow harness with `account(api,2)` and enable pointer and palette paths for every combination. Require one chart table with two column headers and as many body rows as bars (12 observed). Keyboard, pointer and palette sign-out passed across populated views. Empty views used keyboard throughout and pointer and palette in light solid. Focus is visible in the reviewed [TR](direct-tr-light-solid-tab.png) and [EN](direct-en-dark-glass-tab.png) screenshots. This is automated browser and screenshot evidence. No screen-reader or device pass is claimed.

## Release dependencies

[CI and public checks](external.json) · Render homepage and /health returned 200 on 20 December. HTML hash and both bundle names differ from the candidate. Verify deployment SHA, ID, activation time and assets before authorized live device checks. No live login, SMTP or notification test. Main remained 5d3bfb8. SonarCloud project Subscription-Tracking-System_subscription-tracking-system returned NONE with no conditions. Final main analysis remains pending.

[PO checklist](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/f191014/docs/sprint-4/PO-Final-Submission-Checklist.md) · Record issue-specific acceptance and linked closures for #155, #156, #160 and #161 before #163. Review #193 separately. #167 requires the merged report and submission link. No issue closure, freeze change or release approval is implied.
