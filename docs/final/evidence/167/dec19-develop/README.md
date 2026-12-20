# Develop verification · 19 December

**19 December 2026 · Full workflow on develop · HOLD**

Verified `07e5d12f8029242cc1de39c4efc219cd8ac14fad` with QA `96c942e1c4e4e0750976cda4fe46abf346bd41e7`. At verification GitHub still reported #194 and #195 open. The tree lacks both fixes. This run measures pre-integration develop. The earlier local pair remains separate.

Both production builds, 277/277 Vitest cases, 57/57 smoke checks and 8/8 functional checks passed. #160 reproduced in 4/10 ordinary switch trials. Same-account controls passed 5/5 and instrumented switches passed 2/3. The baseline lacks the shared IndexedDB store and failed both commit probes. #193 reproduced in 16/16 reflow cases. Across 48 views axe reported 0 violations and 152 incomplete observations. All 182 fresh contrast samples (152 flagged observations and 30 additional success-text samples) met 4.5:1 with a minimum of 4.6385:1. The incomplete axe records remain open.

## Reproduction and run identity

```powershell
python docs/final/qa.py final 07e5d12f8029242cc1de39c4efc219cd8ac14fad
```

[Revision](revision.json) · [Environment](environment.json) · [Built asset hashes](assets.json) · [Stage outcomes](status.json) · [Local archive SHA-256](archive.sha256)

The complete local archive includes screenshots and detailed logs. Its ZIP integrity and per-file hashes were checked. This directory contains selected output. [CI snapshot](ci.json) records the branch tips and open PR heads before this documentation update. All reported checks succeeded. The broader local workflow exited with failures.

| Scope | Evidence |
|---|---|
| Production smoke and frontend tests | [Smoke](smoke.txt) · [Vitest](vitest.txt) · [Coverage](coverage.json) |
| EN/TR regressions | [Functional checks](functional.txt) |
| #160 | [Per-tab requests](account-switch.txt) · [Controls and transaction probes](controls.txt) |
| #193 | [Native calibration](reflow-base.json) · [320 × 800 and native 400% at 320 × 240](reflow-results.json) |
| Accessibility | [48 views](matrix.txt) · [Summary](summary.json) · [Fresh contrast samples](contrast.csv) |

## Outstanding decisions

Keep #184 draft. Re-fetch develop after integration, confirm both fixes in the tree and run the full workflow on that exact SHA. Recheck CI and closeout evidence for #155, #156, #160 and #161 under #163, and #193 separately. #167 requires the final report to be merged and linked. No freeze lift or acceptance was requested.

The [PO decision](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#issuecomment-7863247047) requires independent manual screen-reader retesting or explicit release-owner approval and disclosure of the limitation. Physical Android is unverified. Live deployment verification still requires authorization. #181 needs review and final main SonarCloud Quality Gate evidence. [#188](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/188#issuecomment-7838834943) is a deferrable copy change.
