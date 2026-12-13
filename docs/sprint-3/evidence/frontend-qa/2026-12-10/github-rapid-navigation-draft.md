# [Bug] An earlier view transition can overwrite the last navigation shortcut

**Severity** P2. The selected page changes after navigation completes. The result requires near-simultaneous input, and selecting the desired page again recovers.

**Environment** Windows, installed Google Chrome 158.0.8127.108, animations enabled. Reproduced on production builds of [develop `8e6a50d`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/8e6a50d) and [PR #129 `2ad28f1`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/129), in EN/TR at 1366 × 768 and at 390 × 844 with touch-enabled Chrome mobile emulation and keyboard input.

## Steps

1. Sign in to an account with subscriptions. Open Dashboard and let the view settle.
2. Press navigation shortcuts `2` (Subscriptions) and then `3` (Calendar) almost together.
3. Wait for the view transition to settle. For reliable automated reproduction, send both ordered key-down events in one burst through Chrome DevTools Protocol. Recorded gaps were 0.3–1.4 ms. No View Transitions API stubs were installed.

**Expected** Calendar remains selected after the transition.

**Actual** Calendar becomes selected first. Subscriptions then replaces it and remains selected. Chrome recorded both key-down events as trusted. Reproduced 16/16 on each build, four times per locale and viewport. Sequential CDP key presses with separate awaited commands did not reproduce the overwrite in 80 attempts per build.

**Related** [#128](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/128) tracks an unhandled transition rejection. PR #129 resolves that rejection in its CI run. This draft concerns the final selected page and reproduces on the candidate.

## Evidence

- Develop [EN desktop screenshot](8e6a50d/navigation-keyboard-proof/en-US-desktop-native-keyboard-navigation-actual.png), [TR mobile screenshot](8e6a50d/navigation-keyboard-proof/tr-TR-mobile-native-keyboard-navigation-actual.png), [trusted input and view sequence](8e6a50d/navigation-keyboard-proof/targeted-results.json).
- PR #129 [EN desktop screenshot](2ad28f1/navigation-keyboard-proof/en-US-desktop-native-keyboard-navigation-actual.png), [TR mobile screenshot](2ad28f1/navigation-keyboard-proof/tr-TR-mobile-native-keyboard-navigation-actual.png), [trusted input and view sequence](2ad28f1/navigation-keyboard-proof/targeted-results.json).
