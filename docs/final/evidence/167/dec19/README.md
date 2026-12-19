# 19 December 2026 · Independent QA · HOLD

The [original review](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#issuecomment-7866443123) covered #194 at `75531304cf7563f914049ebe4ef9dedbf5759603` and #195 at `c09556e9eafd0d5a1cbd67553d8c01265262db33`. Both branched from `07e5d12f8029242cc1de39c4efc219cd8ac14fad`. The local pair `63dd7b745c238c7b3b507b9fe33b6abd06af492b` has those two parents. Recreate the source tree with `git merge-tree --write-tree` on the two heads and use a local commit of that tree if the local SHA is unavailable.

## Why the controls timed out

The [December 18 timeout](../07e5d12/browser.txt) remains intact. On December 19 the original controls runner inherited full mode. It waited eight seconds for tab B to submit even when tab A had already recorded the switched account’s reminder. All three instrumented trials timed out on [#195](original-195-controls.txt) and on the [pair](original-pair-controls.txt). The logs record lock activity. A timeout alone cannot establish how many requests occurred.

Harness `5bf51403dc39f66dafa678492e693c4a80d79ce2` checks both tabs in every mode. It derives the expected tags from the API-created subscriptions, requires exactly two owner requests followed by exactly one other-account request across the tabs, and verifies the accepted marks. After rejecting the pending owner request, a fresh tab must retry that exact tag once. The 700 ms observation window is unchanged. The separate native IndexedDB probes remove the local mirror and verify commit before callback exit, a subsequent hit without delivery, and a miss followed by one successful retry after rejection.

## Reproduction

Run from the QA checkout with the local Windows Playwright and Node environment. Each command builds both application components and uses isolated SQLite and controlled worker responses. The first command is expected to fail.

```sh
python docs/final/qa.py 160 07e5d12f8029242cc1de39c4efc219cd8ac14fad
python docs/final/qa.py 160 63dd7b745c238c7b3b507b9fe33b6abd06af492b
```

| Check | Original develop | Local pair |
|---|---|---|
| Ten fresh account switches | [7 duplicate trials](baseline-account-switch.txt) | [10 passed](candidate-account-switch.txt) |
| Same account, instrumented switch and commit order | [Trace](baseline-controls.txt) | [5 + 3 + 2 passed](candidate-controls.txt) |
| EN/TR functional regressions | [Results](baseline-functional.txt) | [Results](candidate-functional.txt) |
| Build and stage status | [Baseline](baseline-status.json) | [Candidate](candidate-status.json) |

Trial 7 on the baseline shows both tabs submitting SUB-8111. The baseline predates IndexedDB, so transaction probe failures are separate from the duplicate count.

## Earlier combined run on the same source tree

[Environment](environment.json) · [Vitest totals](test-totals.txt) · [Coverage](coverage.json) · [Smoke](smoke.txt) · [Native zoom calibration](reflow-base.json) · [16 reflow observations](reflow-results.json) · [Chrome accessibility tree sample on #194](accessibility-tree.txt)

The earlier run used QA revision `3038d9b1cccdf2d5c0120b5778894b104388c79e` with coverage, smoke, notification and reflow suites selected. Its controls failed as documented above. Only the targeted #160 workflow was repeated after correction. The isolated pair has no release designation. Full integrated QA, accessibility disposition and physical device verification remain pending.
