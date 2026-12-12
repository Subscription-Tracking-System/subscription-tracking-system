# [Accessibility] Row menu consumes Tab and Shift+Tab without advancing focus

Draft for the existing [row menu acceptance item #120](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/120).

**Severity** P2. Keyboard navigation remains possible with a second keypress, but the first Tab or Shift+Tab after opening the menu does not continue in the requested direction.

**Environment** Windows, Google Chrome 158.0.8127.108, production builds of `develop` at `8e6a50d` and [PR #129](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/129) at `2ad28f1`. Reproduced in EN and TR at 1366 × 768 and in Chrome touch-enabled mobile emulation at 390 × 844 with keyboard input.

## Steps

1. Open Subscriptions with at least one subscription. Focus the first subscription name using the keyboard.
2. Press Shift+F10 and check that the menu is open with focus on Show details.
3. Press Tab once. Repeat from step 1 with Shift+Tab.

**Expected** The menu closes and focus continues in the requested direction. In the tested list, Tab goes to Edit and Shift+Tab goes to Download CSV. Escape can restore focus to the subscription link. The existing #120 wording groups Escape and Tab with focus return. Clarify that acceptance wording against the WAI-ARIA menu keyboard pattern. [WAI-ARIA menu pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/)

**Actual** Both keys close the menu and focus the subscription name. A second Tab or Shift+Tab is required to reach Edit or Download CSV. This occurred in 8 of 8 checks on each build.

## Evidence

- EN desktop Tab, [open menu](8e6a50d/en-US-desktop-Tab-menu.png), [actual focus](8e6a50d/en-US-desktop-Tab-actual.png), [normal tab order](8e6a50d/en-US-desktop-Tab-expected.png).
- TR mobile Shift+Tab, [open menu](8e6a50d/tr-TR-mobile-Shift%2BTab-menu.png), [actual focus](8e6a50d/tr-TR-mobile-Shift%2BTab-actual.png), [normal tab order](8e6a50d/tr-TR-mobile-Shift%2BTab-expected.png).
- [Develop focus records](8e6a50d/targeted-results.json) and [PR #129 focus records](2ad28f1/targeted-results.json).
