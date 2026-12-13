# Sprint 2 Figma and HTML Prototype QA Review

## Purpose and Scope

This review evaluates the Sprint 2 design deliverables tracked in [Issue #35](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/35). It covers the HTML prototype's bilingual layout, core subscription flows, and selected keyboard interactions. The [US-04 layout test plan](../us-04-ui-layout-test-plan.md) informed the viewport and long-text checks. The functional tests exercised the prototype's simulated data and responses.

## Test Environment and Materials

| Item | Value |
| --- | --- |
| Tested develop commit | `f1d3cbce8539a8d92aff2bd43a3a9803b4bf5cd1` |
| Browser | Google Chrome 157.0.8103.80, headless with Playwright on Windows |
| Entry point | Local copy of [`prototype/index.html`](../../prototype/index.html) at the tested commit |
| Locales and layout viewports | TR and EN at 1366 × 768, 768 × 1024, and 390 × 844 CSS px |
| Interaction tests | 390 × 844 CSS px |
| Design references | [Prototype inventory](figma-prototype.md), [user flows](user-flows.md), and [UI–API integration map](ui-api-integration-map.md) |

The repository contains the screen map, user-flow and shared error diagrams, a Figma link, design tokens, 72 PNG exports, and 468 hotspot definitions. The earlier availability review recorded these materials as unverified. Their presence is confirmed at the reviewed commit. Token parity with rendered styles, the presence of the Figma link in the final Sprint 2 report, and live Figma interactions remain unverified.

## Test Results

**19 recorded cases: 14 Pass, 3 Fail, 1 Blocked, and 1 Not Run.** Each layout case exercised the dashboard, stress list, form validation, and delete modal. Its result covers measured horizontal overflow of the page and selected components. The TR mobile stress and validation captures also received a visual check. Layout evidence links show representative states.

| Test ID | Expected behavior | Observed behavior | Status | Evidence |
| --- | --- | --- | --- | --- |
| LAY-TR-1366 | The TR layout fits 1366 × 768 without horizontal overflow. | All four states measured 0 px page overflow. The sampled components showed no horizontal overflow. | Pass | [TR desktop stress](evidence/figma-review/LAY-tr-1366-stress.png) |
| LAY-EN-1366 | The EN layout fits 1366 × 768 without horizontal overflow. | All four states measured 0 px page overflow. The sampled components showed no horizontal overflow. | Pass | [EN desktop stress](evidence/figma-review/LAY-en-1366-stress.png) |
| LAY-TR-768 | The TR layout fits 768 × 1024 without horizontal overflow. | All four states measured 0 px page overflow. The sampled components showed no horizontal overflow. | Pass | [TR tablet validation](evidence/figma-review/LAY-tr-768-add-errors.png) |
| LAY-EN-768 | The EN layout fits 768 × 1024 without horizontal overflow. | All four states measured 0 px page overflow. The sampled components showed no horizontal overflow. | Pass | [EN tablet delete modal](evidence/figma-review/LAY-en-768-delete.png) |
| LAY-TR-390 | Long names, Turkish characters, large amounts, and actions remain readable at 390 × 844. | All four states measured 0 px page overflow. The unbroken name and long action label wrapped. `İstanbul ışık şeker yağmur` and `₺1.234.567,89` remained legible. | Pass | [TR mobile stress](evidence/figma-review/LAY-tr-390-stress.png) |
| LAY-EN-390 | The EN list and modals fit 390 × 844 without horizontal overflow. | All four states measured 0 px page overflow. The sampled components showed no horizontal overflow. | Pass | [EN mobile stress](evidence/figma-review/LAY-en-390-stress.png) |
| MOB-SAVE | Selecting `Kaydet` on an invalid TR mobile form keeps it open and associates errors with the fields. | The form remained open. Name, price, and date errors appeared. All three inputs had `aria-invalid` and valid `aria-describedby` references. | Pass | [Validation after Save](evidence/figma-review/MOB-SAVE.png) |
| MOB-CANCEL | Selecting `Vazgeç` closes the form and displays the subscription list. | The modal closed and the `Abonelikler` heading appeared. The demo URL retained its `#add-errors` fragment. | Pass | [List after Cancel](evidence/figma-review/MOB-CANCEL.png) |
| DASH | Selecting TRY, USD, and EUR displays the expected demo totals. | Chrome displayed `TRY 899.50`, `$17.99`, and `€16.06`, respectively. | Pass | [Dashboard](evidence/figma-review/DASH.png) |
| LANG | Switching from EN to TR preserves entries in the open form. | Activating the TR control by keyboard changed the interface language. The entered name and price were cleared. | Fail | [Before](evidence/figma-review/LANG-before.png) · [After keyboard activation](evidence/figma-review/LANG-keyboard.png) |
| ADD | A valid subscription is added and the dashboard updates. | The form closed, active count rose from 2 to 3, and the total changed from `₺899,50` to `₺999,49`. | Pass | [After add](evidence/figma-review/ADD.png) |
| EDIT | Saving a changed name updates the list. | The edited row displayed `QA Edited`. | Pass | [After edit](evidence/figma-review/EDIT.png) |
| PAUSE | Pausing an active subscription excludes it from the total. | Pausing Netflix changed the dashboard total from `₺999,49` to `₺199,99`. | Pass | [After pause](evidence/figma-review/PAUSE.png) |
| DELETE | Confirming deletion removes the selected subscription. | The selected row was absent after confirmation. | Pass | [After deletion](evidence/figma-review/DELETE.png) |
| KEY-FOCUS | The Add button has a visible keyboard focus indicator. Enter opens the modal and focuses its first input. | Chrome reported `:focus-visible` and a solid outline on the trigger. Enter opened the modal and focused the name input. | Pass | [Open form](evidence/figma-review/KEY-MODAL.png) · browser focus observation recorded here |
| KEY-MODAL | Tab remains within the open modal. | After Save, successive Tab presses moved focus behind the modal to Dashboard, Subscriptions, and TR. | Fail | [Open form context](evidence/figma-review/KEY-MODAL.png) · focus sequence recorded here |
| KEY-ESC | Escape closes the modal and restores focus to the trigger. | Escape closed the modal. Chrome reported `BODY` as the active element. | Fail | [After Escape](evidence/figma-review/KEY-ESC.png) · active element recorded here |
| FIG-PRESENT | Live Figma Present mode opens and hotspots navigate to their intended frames. | The Figma file could not be opened in the QA session. No live navigation was observed. | Blocked | [Figma prototype](https://www.figma.com/design/Oc6ndiEg7g6wfcoTY17YiO/Subscription-Tracking-System---Sprint-2-Prototype?node-id=0-1) |
| A11Y-EXT | Verify Turkish uppercase transformation, screen reader announcements, and contrast separately. | These checks were not completed. The TR mobile stress case separately confirmed readability of the displayed Turkish characters. | Not Run | No dedicated execution evidence |

The screenshots show the UI before or after the recorded actions. Focus selectors and tab order were observed in Chrome and are recorded in the table and findings. The open-form image is shared by KEY-FOCUS and KEY-MODAL because their captures were byte-identical. A full WCAG conformance audit, Lighthouse scoring, and screen reader testing were not run.

## Defect Findings

| Defect | Reproduction steps | Expected behavior | Actual behavior | Proposed severity | Requirement and evidence |
| --- | --- | --- | --- | --- | --- |
| FR-01 · Form data loss on language change | 1. Open the EN Add form at 390 × 844. 2. Enter `QA Spotify` and `99.99`. 3. Use Tab to reach the background TR control and press Enter. | The locale changes while entered values remain intact if the locale switch is available during form entry. | The UI switches to TR and clears both fields. | Major, because entered data is lost | US-01, NFR-USA-02, and the integration map's form state rule. [Before](evidence/figma-review/LANG-before.png) · [After](evidence/figma-review/LANG-keyboard.png) |
| FR-02 · Modal focus reaches background controls | 1. Focus the Add button and press Enter. 2. Tab through the input fields and modal actions. 3. Continue tabbing after Save. | Tab cycles among the modal controls while it is open. | Focus leaves the modal and reaches Dashboard, Subscriptions, and TR. | Major, because background actions can be invoked during a modal task | Keyboard interaction for modal dialogs. [Open form](evidence/figma-review/KEY-MODAL.png) · KEY-MODAL focus sequence |
| FR-03 · Focus is not restored after Escape | 1. Focus the Add button and press Enter. 2. Press Escape while the modal is open. 3. Inspect the active element. | The modal closes and focus returns to the Add button. | The modal closes and the active element is `BODY`. | Moderate, because keyboard users lose their position | Modal dismissal and focus return. [After Escape](evidence/figma-review/KEY-ESC.png) · KEY-ESC active element |

The modal expectations follow the [WAI-ARIA Authoring Practices dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). The reported severities are QA proposals.

## Pending Verification

- **Potential Figma and HTML navigation discrepancy.** The repository [hotspot definitions](../../prototype/figma/hotspots.json) map both `Kaydet` and `Vazgeç` from TR mobile `add-errors` to `tr/mobile/subscriptions`. In Chrome, Save with invalid data retained the form and displayed its errors, while Cancel displayed the list. Verify both paths in live Present mode and confirm the intended handling of invalid and corrected submissions with the design owner.
- **Additional accessibility coverage.** The three observed keyboard and form findings warrant retesting after fixes. Contrast, screen reader announcements, Turkish uppercase transformation, Lighthouse scoring, and full WCAG conformance remain unevaluated.

## Conclusion

The HTML prototype supported the tested subscription operations and passed the measured layout checks across both locales and three primary viewport sizes. Three defects remain open for triage and retest. Live Figma interaction verification remains blocked for this review.
