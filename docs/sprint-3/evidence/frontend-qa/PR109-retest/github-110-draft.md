### Independent frontend retest on develop `a464e3a`

**Pass.** The real Chrome accessibility tree exposed one name for each of the four navigation buttons in English and Turkish at 1366, 768 and 390 px. Tab and Shift+Tab moved focus in order. Enter and Space activated the destinations and updated `aria-current="page"`.

The QA evidence includes the earlier English accessibility snapshot and current navigation trees and screenshots for all six configurations. [Merged PR #109](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/109)
