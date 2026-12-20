# Frontend QA audit · 19 December 2026 · HOLD

## Scope and decisions

Develop advanced from tested `07e5d12f8029242cc1de39c4efc219cd8ac14fad` to [8e54689e1966c658715f501fa4830e61bdd70f35](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/8e54689e1966c658715f501fa4830e61bdd70f35) during this audit. #181 received approval and merged. Only the SonarCloud workflow and properties changed. Both commits have the same src tree `4c2107bce6107f6ebf3105355e4403ccdb3d2f14`. [Six post-merge checks](post181-ci.json) passed. [Mona owns the final main analysis](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/181#issuecomment-7867205395).

The [initial review snapshot](reviews.json) predates #181 approval and merge. Independent approvals still match the open heads of #194, #195 and #188. [#188 can be deferred](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/188#issuecomment-7838834943). No new frontend source change triggered a repeat run.

[Meri??s release decision](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/180#issuecomment-7867337832) requires a posted release-candidate SHA after the fixes and documentation align. Before the release PR or tag, #180, #196, #184 and #181 must be merged as applicable and App CI, Contract CI, Compose smoke and E2E smoke must pass on the candidate. The separate backend rerun and Docker persistence evidence belong to #180. Frontend QA must confirm #155/#156/#160/#161 and #193 on the integrated revision.

[CI before this update](ci-before-update.json) covers main, develop and all open PR heads. The current workflow on develop runs fewer cases than the local QA workflow. The local pair is outside GitHub CI.

| Responsibility | Completed evidence | Outstanding |
|---|---|---|
| #163 · independent QA | [#155 and #156 EN/TR](../dec19-develop/functional.txt), [#161 samples](../dec19-develop/contrast.csv), [#160 control and fix](../dec19/README.md) | Verify integrated #160 and confirm linked issue dispositions with the owner. All four issues remain open. |
| #193 | [16 pre-fix failures](../dec19-develop/reflow-results.json) and [16 local passes](../dec19/reflow-results.json) | Rerun after integration. |
| #167 | [Report](../../../e2e-test-report.md), [coverage](../../../frontend-coverage.md), [RTM](../../../../sprint-3/FRONTEND_RTM.md), checked local ZIP and selected evidence | Run the full suite on the integrated SHA. Record decisions before review, merge and submission linkage. |
| #170 · personal input | [Contributions](../../../../../CONTRIBUTIONS.md#sprint-4) | Release authorization and submission belong to the release owner. |

Rechecked the original ZIP digests and internal manifests for the full develop run, isolated pair and corrected #160 run. Reconciled build statuses, counts, V8 totals, reflow results and contrast rows. The pair’s original controls timed out. Its later corrected notification run passed. No new application run is claimed.

## Deployment and manual evidence

[Mona’s last confirmed deployment](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167#issuecomment-7848384122) was main `4d43809520d8f606e45e7e80151a23e56cb29abb`, deploy `dep-dcfitc5g1s2s73aod98g`, auto-deploy off. The [19 December public checks](render.json) at 12:35 UTC returned HTTP 200 for the homepage and health endpoint. Both asset names and the HTML digest differ from [develop](../dec19-develop/assets.json) and the [isolated pair](pair-assets.json). The public checks do not identify a current deployment SHA. No live account or notification was exercised.

S4-M01 remains NOT VERIFIED. Match the active deployment SHA, deploy ID, activation time and assets to the integrated candidate before using the [Android steps](../07e5d12/android.md) and a fresh copy of the [record sheet](../07e5d12/android.csv). Record the identity again at completion.

[Şule’s decision](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#issuecomment-7863247047) keeps manual screen-reader verification open. Only the Quick Start heading was confirmed. An independent verifier should repeat the [checklist](../reflow-07e5d12/narrator.md) on the integrated build, using its actual wording. Skipping that retest requires explicit release-owner approval and disclosure. No release authorization was found. Keep #184 draft.
