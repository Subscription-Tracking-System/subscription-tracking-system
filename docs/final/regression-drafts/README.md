# Sprint 4 browser regressions

The E2E smoke workflow now runs the functional group against its existing production server. It reuses the EN/TR worker ordering, dismissal, dialog validation and persistence, and Quick Start partial-retry checks. The original smoke, Vitest and full axe assertions remain separate. The [functional output](../evidence/167/07e5d12/functional.txt) covers eight locale/case combinations.

## Account-switch regression #160 · historical reproduction

[Integrated 98093f3](../evidence/167/dec20/README.md) passed 10/10 switches and both transaction probes. The failure below applies to the earlier baseline.

Use a disposable local production server with fresh SQLite, public reminders disabled and no SMTP, as in the [E2E workflow](../../../.github/workflows/e2e-smoke.yml). Build the application from 07e5d12f8029242cc1de39c4efc219cd8ac14fad for the baseline. Keep this QA checkout for the test commands. With Python 3.12 and Playwright Chromium installed, run from the QA root against that server.

```sh
python -u docs/final/regression-drafts/browser_cases.py --port 8000 --suite functional
python -u docs/final/regression-drafts/browser_cases.py --port 8000 --suite account-switch
```

The second command runs ten fresh contexts and exits nonzero on any failed trial. Count calls in both tabs since either can handle the shared session change. The controlled rejection then exercises recovery on the original account. All modes compare the combined request sequence with the exact tags derived from both accounts. Full mode also requires --axe. The 700 ms window matches the diagnostic run and cannot rule out later calls.

The [original investigation](../evidence/167/07e5d12/README.md) found duplicates in 8/10 trials. The [independent command validation](../evidence/167/07e5d12/account-switch.txt) failed 5/10. Both results are FAIL. On 19 December the controls runner stopped requiring tab B to win. Run python docs/final/qa.py 160 FULL_SHA to include five same-account controls, three instrumented switches, and accepted and rejected transaction probes. The probes remove the local mirror between tabs and require a native IndexedDB commit before the lock callback exits, a hit without resubmission after acceptance, and a miss with exactly one retry after rejection. The baseline predates IndexedDB. Use duplicate request tags from the ten uninstrumented trials to identify the original defect independently of the transaction probes. CI on this draft still targets the pre-integration application. Enable the race suite as a required CI step once both fixes are integrated.

## Historical draft notes


**17 December snapshot.** None of #173–176 had merged on 17 December 2026. These cases run against the combined candidate. They are outside the production test directory and the 269 Vitest and 57 smoke counts.

## Coverage review

| Issue and existing source | Covered by the PR | Gap and independent draft |
|---|---|---|
| [#155 · 4 cases](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/cc50b59a8c16b32875dcd53f8f398ad7392e5b95/src/frontend/src/components/test-notification-late-error.test.tsx) | Late error replaces success, stable success, older and latest native error handling | S4-D155 resolves a delayed worker success after a newer rejection. Both locales must retain only the error. Further case after merge: close and reopen while a request remains pending. |
| [#156 · 3 cases](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/e2dd2d33ac6e0a46c465fe2fdd9050940a4546f2/src/frontend/src/components/dismissed-permission-prompt.test.tsx) | Single dismissal and retry, denial, Turkish dismissal message | S4-D156 dismisses twice in both languages, checks no calls and a third request reaching the worker. Browser-driven prompt suppression still needs a manual run. |
| [#160 · 4 cases](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/aa35231b68a16b8c96f926a7fbd64f50d45f2823/src/frontend/src/lib/notify-across-tabs.test.ts) | Two module instances, one shared lock, recovery, missing or failing lock manager | S4-D160 mixes one pending and one accepted item. A second account uses an identically named subscription while delivery is pending. After rejection, close both tabs and return to the first account in a fresh tab. Only the failed item may retry. Account switching uses the same origin and storage, with distinct subscription IDs. |
| [#161 · 6 cases](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/9996ca96b4a62f58e8d3a3fea0e822d53e568d08/src/frontend/src/success-message-contrast.test.ts) | Static foreground ratios on four light surfaces, old failing colors and dark theme checks | S4-D161 audits rendered notification success. S4-D183 checks dialog semantics. S4-D182 intercepts only the second creation request, scans the partially saved row and checks the retry does not resubmit the first row. Static colors cannot account for ancestor opacity. |

## Trial execution

Use the [production server setup](../evidence/167/README.md) and [browser_cases.py](browser_cases.py). The draft uses a 393×851 CSS viewport in desktop Chromium with light solid surfaces. It changes browser APIs only in the temporary context. Data stays in the selected local test database.

[Trial output](../evidence/167/draft-results.txt) records EN/TR passes for S4-D155 and S4-D156, and a pass for S4-D160. S4-D182 retried only the failed row in both languages. Contrast failed in EN at 3.76:1 and remained incomplete in TR. S4-D161 remained incomplete in both languages. S4-D183 failed in both. The script exits nonzero when a finding or inconclusive target remains.

The first account-switch experiment timed out with the old tabs still listening for session changes. The passing draft isolates the retry by closing them first. A separate [S4-D160B investigation](../evidence/167/open-tabs.csv) kept the tabs open, rejected only the first attempt and traced each tab. Both trials passed on #175 and the combined candidate. This opt-in investigation is separate from browser_cases.py and CI.

After the PRs land, rerun against the actual merged SHA and compare the upstream tests for overlap. Keep existing failures and incomplete results visible.

## Six-PR rerun

Use the current draft only with all six fixes. The historical trial above used revision 1eeb570. S4-D182 now asserts the saved row has four disabled controls and the failed date remains editable. S4-D183 checks the wrapper, role and name results, invalid input focus, PUT count and persistence after reload. [Historical output](../evidence/167/six-draft.txt) includes unresolved contrast. These experiments remain outside CI and the 277 Vitest and 57 smoke totals.
