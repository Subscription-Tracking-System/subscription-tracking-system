# US-04 – UI Layout Verification: Supplementary Scenarios

> **Status:** Planned – Not Executed; awaiting frontend implementation.
> **Base plan:** [`us-04-ui-layout-test-plan.md`](../us-04-ui-layout-test-plan.md) (UI-01 to UI-10). The base plan is unchanged and remains the primary plan.
> This supplement only adds scenarios the base plan does not cover. IDs start at **UI-11** to avoid collisions.

No UI test has been executed. Expected results are acceptance targets, not observed results.

## 1. Traceability to Issue #4 Acceptance Criteria

| Acceptance criterion (Issue #4) | Base scenarios | Supplementary scenarios |
|---|---|---|
| Long strings in either language do not overflow cards or buttons | UI-01 to UI-04, UI-08 to UI-10 | UI-11, UI-12, UI-13, UI-14 |
| Layout holds across standard viewport sizes | UI-05 to UI-07 | UI-15 |

## 2. Test Data

| Code | Type | Sample text |
|---|---|---|
| D1 | TR, long sentence | Sözleşme koşullarını okudum, anladım ve kabul ediyorum |
| D2 | EN, long sentence | Please review and confirm all the details before submitting your request |
| D3 | Currency amounts | TR: 1.234.567,89 ₺ / EN: $1,234,567.89 / EUR: €1,234,567.89 |
| D4 | Short text | Kaydet / Save |

## 3. Additional Viewports

The base plan uses 1366 × 768, 768 × 1024 and 390 × 844. These extra sizes are test choices, not product requirements.

| Code | Size |
|---|---|
| V1 | 360 × 640 |
| V2 | 412 × 915 |
| V3 | 1024 × 768 |
| V4 | 1920 × 1080 |

## 4. Supplementary Scenarios

All scenarios: **Planned – Not Executed**.

| ID | Scenario | Data / Screen | Expected result |
|---|---|---|---|
| UI-11 | Multi-line card description | D1, D2 at 768 × 1024, 1920 × 1080, V1 | Text is readable or truncated in a controlled way (e.g. line-clamp); card height is not broken and alignment with neighboring cards is preserved |
| UI-12 | Button group (2-3 buttons side by side) | D1 at 390 × 844, V1 | Buttons stack when they do not fit, without overlapping; tap targets stay usable (proposed ≥ 44×44 px) |
| UI-13 | Long currency amounts in cards (TRY, USD, EUR) | D3 at 390 × 844, V1 | Amount and currency symbol stay inside the card, are not clipped, and do not push other content out |
| UI-14 | Short text regression | D4 at all base and additional viewports | Alignment and spacing stay intact; buttons keep a sensible minimum width |
| UI-15 | Additional viewports and 320 px reflow | Base UI-01 to UI-04 data at V1 to V4 and 320 px width | Same expected results as base UI-01 to UI-04; no horizontal scrolling at 320 CSS px, no loss of content or function |

## 5. Assumptions

- The UI is not implemented; scenarios run once a frontend exists.
- Real execution must produce real results and screenshots; plans must not be relabeled as passes.
