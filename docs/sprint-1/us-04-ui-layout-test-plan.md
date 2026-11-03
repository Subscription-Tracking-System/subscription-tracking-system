# US-04 – TR/EN UI Layout Verification Test Plan

> **Status:** Draft (the application is not implemented yet, so no real UI testing has been performed)
> **Scope:** Verify that long Turkish and English texts do not overflow or get truncated in cards and buttons
> **Note:** The Test Coverage Analysis and the OpenAPI gap analysis are separate work and are not repeated here.

## 1. Test Data (Long TR/EN Text Sets)

The Turkish strings are intentional test data and must stay in Turkish.

| Code | Type | Sample text |
|---|---|---|
| D1 | TR, long sentence | Sözleşme koşullarını okudum, anladım ve kabul ediyorum |
| D2 | TR, long single word | Muvaffakiyetsizleştiricileştiriveremeyebileceklerimizdenmişsiniz |
| D3 | TR, special characters | İĞÜŞÖÇ ığüşöç (with `uppercase` transform: i → İ) |
| D4 | EN, long sentence | Please review and confirm all the details before submitting your request |
| D5 | EN, long word without spaces | Internationalization_and_Localization_Verification_Process |
| D6 | Mixed, long email/URL | cok.uzun.bir.kullanici.adi@ornek-alan-adi.com.tr |
| D7 | Short text | Kaydet / Save |

## 2. Standard Screen Sizes

| Code | Device class | Resolution |
|---|---|---|
| V1 | Small mobile | 360×640 |
| V2 | Mobile | 390×844 |
| V3 | Large mobile | 412×915 |
| V4 | Tablet portrait | 768×1024 |
| V5 | Tablet landscape / small laptop | 1024×768 |
| V6 | Laptop | 1366×768 |
| V7 | Desktop | 1920×1080 |

**Additional conditions:** 200% browser zoom, reflow at 320 px width (WCAG 1.4.10), and layout preserved when switching language without a page reload.

**Priority (once the app is ready):** V1, V2, V4, V6.

## 3. Test Scenarios and Expected Results

| ID | Scenario | Data / Screen | Expected result |
|---|---|---|---|
| UI-01 | Card title, long TR text | D1 + V1-V7 | Title stays within card bounds, wraps to 2 lines or is truncated with "…"; no overflow outside the card, no overlapping |
| UI-02 | Card title, long EN text | D4 + V1-V7 | Same as UI-01 |
| UI-03 | Multi-line card description | D1/D4 + V1, V4, V7 | Text is fully readable or truncated in a controlled way (line-clamp); card height is not broken and alignment with neighboring cards is preserved |
| UI-04 | Button label, long TR | D1 + V1-V7 | Label stays inside the button; it either wraps or the button grows. No truncation, overflow, or vertical text shift |
| UI-05 | Button label, long EN | D4 + V1-V7 | Same as UI-04 |
| UI-06 | Long word without spaces | D2, D5, D6 + V1, V2 | Word does not overflow its container (`overflow-wrap` / `word-break`), no horizontal scroll appears |
| UI-07 | Turkish character rendering | D3 + all screens | İ, ı, Ş, Ğ, Ü, Ö, Ç render correctly; diacritics are not clipped and line height is sufficient |
| UI-08 | Language switch (TR ↔ EN) | All screens | Layout does not break on instant switch, sizes change in a controlled way, scroll position and focus are preserved |
| UI-09 | Button group (2-3 side-by-side buttons) | D1 + V1, V2 | If they do not fit, they stack vertically without overlapping; tap target stays ≥ 44×44 px |
| UI-10 | Form field label and placeholder | D1/D4 + V1, V2 | Label is not truncated, placeholder does not overflow, error message appears without pushing the field |
| UI-11 | Navigation / menu items | D1/D4 + V1, V4 | Menu items do not overflow; switch to hamburger menu works correctly |
| UI-12 | Tooltip / truncation behavior | D1/D4 + V6 | Full text of truncated content is accessible via tooltip or detail view |
| UI-13 | 200% zoom and 320 px reflow | D1/D4 | No horizontal scroll, no content loss, all functions remain usable |
| UI-14 | Short text (regression) | D7 + V1-V7 | Alignment and spacing are not broken; buttons keep a minimum width |
| UI-15 | Missing translation (fallback) | Missing key | Key name (e.g. `btn.save`) is never shown; default-language text is displayed instead |

## 4. Acceptance Criteria (to be filled from US-04)

- [ ] _Add the acceptance criteria from the US-04 issue here_
- [ ] _Map scenario IDs to acceptance criteria_

## 5. Assumptions and Dependencies

- The UI is not implemented yet; scenarios will be executed once the application is ready.
- The screen list will be updated once the target platform and framework (web/mobile, React, etc.) are confirmed.
- According to the README, the planned interface is web-based with TR/EN support.
