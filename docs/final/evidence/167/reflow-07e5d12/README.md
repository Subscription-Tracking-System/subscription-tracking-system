# Header reflow · 18 December 2026 · FAIL

Develop `07e5d12f8029242cc1de39c4efc219cd8ac14fad`, local production build, fresh SQLite, Windows, headless Chrome 159.0.8154.108. Automated Playwright measurements. Release HOLD. [Manual Narrator checklist](narrator.md) remains unverified.

## Reproduction and evidence

Sign in with an empty QA account. Open Dashboard at scroll origin. Use a 320 × 800 CSS px viewport at 100%, then start from a measured 1280 × 960 content viewport at 100% and set native Chrome page zoom to 400%. We used disposable profiles with Chrome default zoom levels 0 and log(4)/log(1.2), the same 1298 × 1056 outer window and no emulated viewport for zoom. Confirm innerWidth 320, innerHeight 240 and devicePixelRatio 4. Repeat in EN/TR, light/dark and glass/solid. Measure the root, header and Reminders dialog. Compare before and after panning right. Focus the currency selector, press Tab, then Enter to test Sign out.

All 16 views required a 37 px horizontal pan to see the complete header. The root measured 357 px wide with vertical content taller than the viewport. Reminders had 286 px client and scroll widths. The background header accounts for the page overflow. Direct 320 px placed the 38 px Sign out button at 319.44–357.44 px. Native 400% placed it at 318.92–356.92 px. Its SVG and paths were entirely off screen. Tab focused it at scrollX 0 and Enter signed out in every view. The icon was visually clipped at the viewport edge, recoverable by panning. On a populated account in light solid mode both locales at both sizes also supported signing out via the visible command palette.

[Full matrix](matrix.csv) · [DOM boxes and diagnostics](dom.json) · [320 px](direct-en-light-solid.png) · [Panned](direct-en-light-solid-pan.png) · [400%](zoom-tr-light-solid.png) · [Panned](zoom-tr-light-solid-pan.png) · [Tab focus](zoom-en-light-solid-focus.png). Main captures use method-language-theme-surface filenames. Direct focus captures use a populated account. Native zoom captures use empty accounts and Chrome Page.captureScreenshot at 1280 ? 960 physical pixels. These replace the cropped native screenshots in 4267b70. The original DOM measurements remain unchanged.

## Cause

In [Header.tsx](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/07e5d12/src/frontend/src/components/Header.tsx#L94), the last button under .topbar .wrap .controls is Sign out / Çıkış yap. [styles.css](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/07e5d12/src/frontend/src/styles.css#L398-L415) keeps .controls at width 100% with flex-wrap nowrap. The later 8 px gap wins over 6 px. The 14 px wrapper padding on each side leaves 292 px. Four 38 px buttons, the language group (~86 px), currency field (~65 px) and five gaps (40 px) need ~343 px. Icon buttons use flex none (line 313). Settings is absolute. Glass and avatar are hidden at this breakpoint. Only the last button and its SVG subtree cross the viewport edge.

In four separate populated-account diagnostics, temporarily allowing .controls to wrap in the browser changed root width 357 → 320 → 357 on restoration. No repository CSS changed.

## WCAG decision

[WCAG 2.2 SC 1.4.10 Reflow, Level AA](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) applies at 320 CSS px to these vertically scrolling pages. The independently actionable header controls have no essential two-dimensional relationship such as a map, data grid or editing toolbar tied to a canvas. Reflowing them preserves meaning. The palette mitigates loss of function, but the visible header still requires two-axis page scrolling to inspect and operate its controls. Do not hide overflow or remove keyboard access. Retest all 16 views after correction.
