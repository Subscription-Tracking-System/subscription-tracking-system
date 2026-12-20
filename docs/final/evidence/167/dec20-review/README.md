# 20 December · PO review follow-up

[Review](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#pullrequestreview-6429719810) · Candidate `98093f347c820b0c231f297715200a120cc7fc19` · DRAFT / HOLD

## Axe disposition

[152 observations](axe-disposition.csv) · [182 original measurements](../dec20/contrast.csv) · [Archive digest](../dec20/archive.sha256)

The archive digest was checked before reading run/scans.json. Across 48 views, all 152 incomplete nodes concern color-contrast. Each view and CSS selector matches exactly one measurement in contrast.csv. The line number includes the header. The additional 30 .ok-text samples have no matching incomplete observation. Views beginning with quick refer to Quick Start. Other views refer to Reminders. The remaining fields identify locale, CSS width, theme and surface.

Category A (manual alternative verification) 0, B (documented exclusion) 0, C (still unverified) 152. The automated measurements were made separately. They do not resolve the axe observations. Record manual method, environment, observation ID and evidence before changing any disposition. No conformance claim.

## #193 keyboard evidence

[Forward and reverse trace](header.csv) · [Header source](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/98093f347c820b0c231f297715200a120cc7fc19/src/frontend/src/components/Header.tsx) · [Populated reflow](../dec20/populated.json)

Chrome 159.0.8154.108 on Windows 11, local production build, disposable populated accounts. The prior Tab trace was reused. For the new reverse check, focus the last control, Tab once beyond it and Shift+Tab eight times. At each step compare the active element to the expected visible DOM control and check focus-visible, outline and center-point hit testing. At Settings, Notifications and the command palette press Enter, check that focus enters the dialog, then Escape and verify visible focus returns to the trigger. Blank dialog fields mean no dialog probe on that step.

Tab followed palette → theme → notifications → settings → TR → EN → currency → sign out. Shift+Tab followed the exact reverse. Both directions reached 128/128 expected controls across EN/TR, both themes and surfaces at 320 × 800 and native 400% (320 × 240). Each had a solid 3 px outline and unobstructed center. All 48 dialog entry and return probes passed. Settings appears above its DOM neighbors, so focus moves between rows. Furkan's meaningful-order decision remains open. Browser keyboard evidence does not assess spoken output.

## Remaining acceptance evidence

The four independent closures are [#155](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/155#issuecomment-7884187990), [#156](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/156#issuecomment-7884188604), [#160](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/160#issuecomment-7884189236), [#161](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/161#issuecomment-7884189872). #163 remains open for aggregate acceptance. #184 stays draft.

An independent verifier should use the [Narrator scenarios](../reflow-07e5d12/narrator.md) on 98093f3 in EN and TR with fresh accounts. Record SHA, date, Windows, Chrome and Narrator versions, voice, actual dialog role/name, headings, validation and success announcements, Budget, Notifications and focus entry, order and return for each language. Earlier wording is historical. Only the earlier Quick Start heading was confirmed. A waiver requires explicit release-owner approval and disclosure.

Render still serves index-B_S0ix1M.js and index-CdQKG90o.css, different from the [candidate](../dec20/assets.json). Physical Android remains unverified. After an authorized matching deployment, verify password reset from request through inbox, link and successful reset. Record environment and timestamp without secrets. Historical reminder delivery does not establish reset delivery.
