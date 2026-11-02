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

| Test ID | Test Scenario | Test Data / Condition | Expected Result |
|---|---|---|---|
| UI-01 | Turkish long text in cards | Display a long Turkish subscription name or description inside a card. | Text should wrap correctly without overflowing or being clipped. |
| UI-02 | English long text in cards | Display a long English subscription name or description inside a card. | Text should remain readable and stay within the card boundaries. |
| UI-03 | Turkish long text in buttons | Display a long Turkish label inside a button. | The label should remain visible without overflowing or being cut off. |
| UI-04 | English long text in buttons | Display a long English label inside a button. | The label should fit within the button or wrap appropriately. |
| UI-05 | Desktop layout verification | Check cards and buttons at 1366 × 768. | No text clipping, overlapping, or unintended overflow should occur. |
| UI-06 | Tablet layout verification | Check cards and buttons at 768 × 1024. | Text should remain readable and the layout should adapt correctly. |
| UI-07 | Mobile layout verification | Check cards and buttons at 390 × 844. | Text should remain visible and should not break the layout. |
| UI-08 | Language consistency | Compare the layout with Turkish and English text. | Both languages should display correctly without layout problems. |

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
