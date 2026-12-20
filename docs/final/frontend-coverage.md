# Frontend coverage · 20 December 2026 · [Release scope](e2e-test-report.md#accepted-limitations)

[Integrated develop 98093f3](evidence/167/dec20/README.md) · [V8 totals](evidence/167/dec20/coverage.json) · [286/286 tests](evidence/167/dec20/vitest.txt). All metrics exceed 50% and remain below 95%.

| Metric | Covered | Total | Coverage |
|---|---:|---:|---:|
| lines | 1485 | 1603 | 92.63% |
| statements | 2012 | 2265 | 88.83% |
| functions | 627 | 702 | 89.31% |
| branches | 1347 | 1569 | 85.85% |

## Historical measurements

The [19 December audit](evidence/167/dec19-audit/README.md) checked both frontend coverage files against the original run archives and recalculated each percentage from covered and total counts using V8’s two-decimal truncation. The two runs use different source trees and denominators. Neither includes backend coverage from #180. The [#181 merge](evidence/167/dec19-audit/README.md) changed CI configuration only. The values below retain their original run SHAs. No release coverage value is available until the fixes are integrated.

## 19 December · Full workflow on pre-integration develop `07e5d12`

[Raw totals](evidence/167/dec19-develop/coverage.json) · [277/277 tests](evidence/167/dec19-develop/vitest.txt). All four metrics exceed the 50% minimum and remain below the 95% target. Recalculate after integration.

| Metric | Covered | Total | Coverage |
|---|---:|---:|---:|
| Lines | 1470 | 1560 | 94.23% |
| Statements | 1992 | 2199 | 90.58% |
| Functions | 620 | 679 | 91.31% |
| Branches | 1341 | 1549 | 86.57% |

## 19 December · Local #194 + #195 candidate `63dd7b7`

[Vitest 286/286](evidence/167/dec19/test-totals.txt) · [V8 totals](evidence/167/dec19/coverage.json). All metrics exceed 50% and remain below 95%. Recalculate on integrated develop.

| Metric | Covered | Total | Coverage |
|---|---:|---:|---:|
| Lines | 1485 | 1603 | 92.63% |
| Statements | 2012 | 2265 | 88.83% |
| Branches | 1346 | 1569 | 85.78% |
| Functions | 627 | 702 | 89.31% |

## 18 December baseline

**Verified baseline** `07e5d12f8029242cc1de39c4efc219cd8ac14fad`. Local detached production candidate, Node 22.17.0, locked dependencies, Vitest and V8 coverage 5.1.2. [Raw totals](evidence/167/07e5d12/coverage.json) · [E2E report](e2e-test-report.md) · [Retest workflow](handover.md).

| Metric | Covered | Total | Uncovered | Coverage | 50% minimum | 95% target |
|---|---:|---:|---:|---:|---|---|
| Lines | 1,470 | 1,560 | 90 | 94.23% | Met | Below |
| Statements | 1,992 | 2,199 | 207 | 90.58% | Met | Below |
| Branches | 1,341 | 1,549 | 208 | 86.57% | Met | Below |
| Functions | 620 | 679 | 59 | 91.31% | Met | Below |

All 21 files and 277 tests passed. The separate Chromium smoke run passed 57/57. Browser probes and manual tests do not contribute to these V8 counts. The branch metric is the lowest and remains above the mandatory floor. Coverage does not resolve #160 or #193.

From src/frontend after npm ci, run `npm run test:coverage -- --no-file-parallelism --testTimeout=30000`. The full workflow archives the candidate totals separately.

## Historical context

[Four-fix baseline](evidence/167/coverage.json) measured 3,085/3,163 statements and lines, 90.46% branches and 89.10% functions. [Six-fix baseline](evidence/167/six-coverage.json) measured 3,091/3,169 statements and lines, 90.34% branches and 89.10% functions. [PR #178](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/178) upgraded Vitest and coverage-v8 from 2.x to 5.1.2 and Vite from 5.x to 8.x. Scope and denominators changed. These percentages alone cannot establish a change in tested behavior.

Final candidate totals, CI, explicit scope and release approval remain pending.
