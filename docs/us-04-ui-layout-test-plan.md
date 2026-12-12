# US-04 – UI Layout Verification Test Plan

## 1. Purpose

The purpose of this test plan is to verify that long Turkish and English text does not overflow, overlap, or get clipped inside cards and buttons across standard viewport sizes.

This document defines the planned test scenarios and expected results for US-04.

**Current status:** Planned – Not Executed; awaiting frontend implementation.

The frontend has not yet been implemented. Therefore, these scenarios are prepared for future UI testing and have not been executed.

## 2. Test Scope

The testing will focus on:

- Long Turkish text inside cards and buttons.
- Long English text inside cards and buttons.
- Text wrapping and readability.
- Content clipping and overflow.
- Layout consistency across different viewport sizes.

Backend functionality and API behavior are outside the scope of this test plan.

## 3. Test Environment

The following viewport sizes are proposed for future testing:

| Device Type | Viewport Size |
|---|---|
| Desktop | 1366 × 768 |
| Tablet | 768 × 1024 |
| Mobile | 390 × 844 |

These are proposed test sizes, not requirements explicitly specified in the user story.

## 4. Test Scenarios

All scenarios below, including UI-09 and UI-10, are **Planned – Not Executed** and await frontend implementation. Expected results are acceptance targets, not observed test results.

| Test ID | Test Scenario | Test Data / Condition | Expected Result |
|---|---|---|---|
| UI-01 | Turkish long text in cards | Display a long Turkish subscription name or description inside a card. | Text should wrap correctly without overflowing or being clipped. |
| UI-02 | English long text in cards | Display a long English subscription name or description inside a card. | Text should remain readable and stay within the card boundaries. |
| UI-03 | Turkish long text in buttons | Display a long Turkish label inside a button. | The label should remain visible without overflowing or being cut off. |
| UI-04 | English long text in buttons | Display a long English label inside a button. | The label should fit within the button or wrap appropriately. |
| UI-05 | Desktop layout verification | Check cards and buttons at 1366 × 768. | No text clipping, overlapping, or unintended overflow should occur. |
| UI-06 | Tablet layout verification | Check cards and buttons at 768 × 1024. | Text should remain readable and the layout should adapt correctly. |
| UI-07 | Mobile layout verification | Check cards and buttons at 390 × 844 at 100% browser zoom. Repeat the narrow-layout check at 200% browser zoom in a desktop browser; record the resulting CSS viewport size and browser version. Browser zoom is separate from mobile pinch zoom. | Text should remain visible and should not break the layout at either zoom level; cards and buttons should reflow without clipping, overlapping, loss of controls, or unintended horizontal scrolling. |
| UI-08 | Language consistency | Compare the layout with Turkish and English text. | Both languages should display correctly without layout problems. |
| UI-09 | Turkish characters and uppercase transformation | Planned – Not Executed. In Turkish-language cards and buttons, display `İ/ı, Ş/ş, Ğ/ğ` and `İstanbul ışık şeker yağmur`. Compare normal text with `text-transform: uppercase` under the Turkish language context (`lang="tr"`), across the proposed viewport sizes. | Characters should remain legible without missing or corrupted glyphs. Uppercase text should read `İSTANBUL IŞIK ŞEKER YAĞMUR`, preserving Turkish casing (`i → İ`, `ı → I`, `ş → Ş`, `ğ → Ğ`). Transformed text should wrap within cards and buttons without clipping, overlapping, or overflow. |
| UI-10 | Long unbroken text in cards and buttons | Planned – Not Executed. Display `AbonelikTakipSistemi` repeated 10 times without spaces in both a card and a button across the proposed viewport sizes. Inspect the applied/computed `overflow-wrap` behavior and observe wrapping. | The unbroken string should wrap at available width using appropriate `overflow-wrap` behavior (for example, `anywhere`), remain readable within both components, and cause no clipping, overlap, or unintended horizontal scrolling. |

## 5. Expected Results and Acceptance Criteria

The UI will be considered acceptable when:

- Long text remains within card and button boundaries.
- Text is not unintentionally clipped or hidden.
- Text does not overlap other UI elements.
- Turkish and English content remain readable.
- The layout remains usable across the proposed viewport sizes.
- No horizontal overflow is introduced by long text.

## 6. Evidence Collection

When the frontend becomes available, the following evidence should be collected:

- Screenshots of Turkish text in cards and buttons.
- Screenshots of English text in cards and buttons.
- Screenshots at desktop, tablet, and mobile viewport sizes.
- Test results indicating Pass or Fail for each scenario.
- Issue references for any identified layout problems.

## 7. Current Sprint Status

Since the frontend has not yet been implemented, the test scenarios are documented but have not been executed.

Actual UI verification and screenshot collection will be performed in a future sprint when the relevant UI components are available.
