# Sprint 3 UI refresh

Owner: Furkan Uğurlu (Implementation & Integration). Frontend only: no change to `api/openapi.yaml` (v0.6.1), the backend or the database.

This document lists what the refresh adds, where every value comes from, how the earlier rules are kept, and where the layout deliberately differs from the Sprint 2 Figma prototype.

## 1. Rules kept from Sprint 1 and Sprint 2

| Rule | Source | How the refresh keeps it |
|---|---|---|
| The total is never computed in the UI | `docs/sprint-2/ui-api-integration-map.md`, principle 1 | Every amount comes from the API: summary totals, forecast month totals and payments, simulation savings. The UI only counts items, compares values to pick the largest, or formats them. The one derived figure is the "≈ per day" line (API yearly total ÷ 365, rounded for display, marked ≈). |
| Design tokens | `prototype/design-tokens.json` | Same primary colours, Inter, radii and shadows. The dark theme reuses the primary family and keeps the brand gradient; its neutrals are derived from the ink and surface tokens. |
| TR/EN for every text (NFR-USA-01) | `docs/sprint-2/quality-measures.md` | All new texts exist in `en.json` and `tr.json`. The language coverage test passes; new dialogs have their own Turkish checks in `refresh.test.tsx`. |
| Five required fields, one submission (NFR-USA-05) | quality measures | The normal form is unchanged. Quick start uses the same five fields per row and one `POST /subscriptions` per subscription. |
| One-click add (US-14, SRS v0.6) | SRS addendum v0.6 (PR #93) | Quick start pre-fills name, category, currency and billing cycle from the catalog; the user enters price and renewal date and reviews every row before saving. Nothing is saved on selection. |
| Delete needs confirmation (US-05) | Sprint 1 | Deleting keeps its dialog. Undo is offered only for status changes (pause, resume, mark as cancelled), which are reversible PATCH requests. |
| Out of scope | Sprint 1 scope | No bank connection, no automatic cancellation, no live exchange rates, no logos. |
| WCAG 2.2 AA, Lighthouse ≥ 95 (proposed) | quality measures | See section 5. |
| Existing selectors | QA tests (#84, #96) | Labels, roles and `data-testid` values used by the tests are unchanged; the subscription name opens the detail panel through a link, so the row keeps its button order (Edit first, Delete last). |

## 2. What is new

| # | Feature | Data source |
|---|---|---|
| 1 | "This month" ring: payments of the current month behind us (count), the month's planned amount, the next payment | `GET /dashboard/forecast` (month total and payments) |
| 2 | Yearly and daily view next to the monthly total | `GET /dashboard/summary` (`totalYearlyExpense`) |
| 3 | Command palette (Ctrl+K / ⌘K): pages, add, notifications, budget, yearly card, theme, language, base currency, sign out, search by subscription name | Local; the subscription list from `GET /subscriptions` |
| 4 | 30-day renewal strip with heat per day; yearly renewals ringed and called out | Forecast payments |
| 5 | Undo for status changes (toast, 7 s) | `PATCH /subscriptions/{id}` back to the previous status |
| 6 | Detail panel: price, status, renewal, trial, yearly cost in the base currency, next payments, reminder days, actions | Yearly cost: `POST /dashboard/simulation` with this subscription switched off (`yearlySaving`); payments: forecast; days: `GET /notifications/settings` |
| 7 | Savings assistant cards with an icon per rule and "Try in simulator" | `GET /dashboard/insights` (US-13 rules, unchanged); the simulator computes the saving |
| 8 | Initials badges: catalog display colour (US-14), otherwise the category colour; text colour chosen for AA contrast | Catalog and category |
| 9 | Dark theme: follows the system setting, manual switch in the top bar and the palette, saved as `sts.theme` | Local |
| 10 | Glass look: a blurred "room with windows" behind the page, drawn with CSS gradients (no image file, no extra request), frosted cards, a left icon rail on desktop and, on phones, a floating bottom tab bar | Local |
| 11 | Quick start for an empty account: pick several popular services, enter price and date, save. After a partial save the saved rows keep a green edge, disabled fields and "✓ Saved" at full contrast (not faded with opacity, #182), and only the failed rows are sent again | Catalog + `POST /subscriptions` |
| 12 | Yearly card ("your year in subscriptions") with PNG download made in the browser; no data leaves the device | Summary totals, category totals, forecast payments (largest picked, items counted) |
| 13 | Reduce transparency: when the system asks for less transparency or more contrast (`prefers-reduced-transparency`, `prefers-contrast: more`), the glass and the backdrop become solid surfaces with visible borders | Local |
| 14 | Loading skeleton: a grey outline of the dashboard while the first data loads (for example while the free server wakes up); decorative, the "Loading…" status stays the accessible message | Local |
| 15 | List search (name or category, case and accent insensitive) and sort (order added, name A–Z, next renewal). No price sort: prices in different currencies would have to be converted in the UI | `GET /subscriptions` |
| 16 | CSV download of the rows on screen: columns and decimals follow the language (TR `;` and `,`, EN `,` and `.`), UTF-8 with BOM for Excel, prices as the API gave them, cells starting with `= + - @` are neutralised (CSV injection) | `GET /subscriptions` |
| 17 | Welcome tour: after a new account is registered on this device, a card offers a four-step tour (pages, adding, Ctrl+K, budget and reminders). It never opens by itself, so the first screen and scripted browser checks are not blocked; it can be replayed from the command palette | Local (`sts.tour`) |
| 18 | Glass effect setting: a toggle in the top bar (desktop and tablet) and in the command palette (all sizes) turns the glass on or off; the choice is kept (`sts.glass`). Default "auto" follows the system setting of item 13 | Local |
| 19 | Monthly / yearly switch on the total card (pill buttons, `aria-pressed`); the monthly view stays the default, as in Sprint 1–2 | `GET /dashboard/summary` (`totalMonthlyExpense`, `totalYearlyExpense`) |
| 20 | Count-up of the big figure on first view and on the switch. The API value is in the DOM the whole time; the in-between frames are drawn in an `aria-hidden` layer over it, run only when motion is allowed, and never on a data change (so an edited total appears at once) | Same figures |
| 21 | A soft light on the glass card edge follows the mouse (fine pointers only; edge only, so text contrast is unchanged; off with solid surfaces) | Local |
| 22 | Category donut: hovering a segment or a legend row enlarges the segment, dims the others and names the category with its amount and share in the centre (the legend still lists every value, so nothing depends on hovering) | `byCategory` |
| 23 | Page change cross-fades with the browser's View Transitions API (no library); skipped when unsupported or when less motion is asked for; the transition layer lets clicks through | Local |
| 24 | The 7-second undo window is shown as a shrinking line in the toast (decorative; the timer is unchanged) | Local |
| 25 | Detail panel: days to the next planned payment as a ring that fills over the billing period, with that payment's amount | Forecast payments |
| – | Thin line of the 12 forecast month totals in the hero card (drawn only, no computed figure) | `GET /dashboard/forecast` |
| – | Dashboard details inspired by modern dashboards: greeting with the first name, current month and peak month highlighted in the forecast with a value label, hover lift on cards, entrance motion for dialogs and the side panel | Local |

Also fixed: drop-down fields in the forms (`select.input`) tiled their arrow over the whole field in the dark theme and showed no arrow in the light theme; they now show one arrow on the right. Also fixed while measuring contrast: category names in the list used the chart colours as text, which are below 4.5:1 on white for Music, Cloud & storage, News and Fitness. Text now uses darker tones of the same colours (`--cat-text-*`); charts keep the original colours.

## 3. Layout differences from the Sprint 2 Figma prototype

The Figma file and `prototype/screens` stay the Sprint 2 baseline. The pages, their order and their content are the same; these differences are deliberate:

| Area | Figma | Now | Reason |
|---|---|---|---|
| Navigation (desktop) | Text buttons in the header | Left vertical icon rail from 1021 px; the label stays in the button for screen readers and shows as a tooltip on hover and focus | Same `nav` element, same buttons, names and order, so tests and the i18n coverage check are unchanged; frees the top bar |
| Surfaces | White cards on a light grey page | See-through frosted cards over a blurred warm room-and-window backdrop (CSS only); status cards show a small icon; the purple primary, Inter, radii and spacing tokens are unchanged | Visual refresh chosen by the team; contrast measured on the worst-case glass colour (below) |
| Top bar | Two rows on narrower desktops | One row from 1021 px (desktop, with the left rail); on tablets (621–1020 px) the page links are in the first row and the controls in the second, as before; the app name is hidden below 1300 px, the base-currency label is visually hidden (still the accessible name) | More room for content; the controls keep their accessible names |
| Mobile navigation | Buttons in the header | Floating glass tab bar at the bottom | Thumb reach on phones; the same `nav` element, so names and order are unchanged |
| Dashboard | Hero + side column | Hero, "this month" and budget in one row, then the status counts, the 30-day strip, charts and lists | Most important figures first |
| Theme | Light only | Light and dark | User preference and system setting |

## 4. Compatibility notes

- `color-mix()` (heat colours, dark category chips) needs Chrome 111, Edge 111 or Firefox 113 or newer; `backdrop-filter` falls back to solid cards and a solid top bar where it is missing (`@supports`). The top bar draws its glass on a pseudo-element, because a blurred ancestor would capture the fixed rail and tab bar.
- Motion respects `prefers-reduced-motion`; transitions name their properties (no `transition: all`).
- The PNG uses the system font if Inter is not loaded; without canvas support the download button does nothing and the card stays on screen.

## 5. Verification

| Check | Result |
|---|---|
| Frontend unit and integration tests (`npm test`) | 197 passed (153 from develop incl. #107 + 28 in `refresh.test.tsx` + 16 in `extras.test.tsx`; the sign-up test also checks the tour card) |
| Type check and production build | Clean |
| End-to-end on the production build (real API, SQLite, test tokens off), `e2e/smoke_test.py` | 57/57 |
| QA browser scripts `e2e/budget_boundaries.py` and `e2e/targeted_regressions.py` | 4/4 boundaries; #103 and #95 pass |
| axe-core 4 (WCAG 2.0/2.1/2.2 A and AA rules) on dashboard (TR and EN), list, detail panel, palette and yearly card, light and dark | 0 violations in 14 audits (the 12 above plus the welcome tour, light and dark) |
| Text contrast of the theme tokens (WCAG formula), light and dark | All pairs ≥ 4.5:1 (lowest: category text on the page background, 4.5). Text on glass measured on rendered pixels: every visible text run on the four pages, light and dark, 1366 px and 390 px, three scroll positions, against the worst pixel behind it with glass on and off (4,088 runs, lowest 4.51:1); dialogs (add/edit form, budget, notifications, palette, yearly card, detail panel) in TR and EN, both themes, glass on and off (1,040 runs, lowest 4.68:1) |
| Top bar height at 1024, 1280, 1366 and 1536 px | One row (67 px) |

Lighthouse was not run in this environment; the QA baseline (#84) can audit the same pages with its fixed Chrome version.

Also in this change: `FE-SIM-01` (#96) now expects the saving of TRY 100.00, because #96 was merged after the free-trial rule of #102; the request and subscription checks are unchanged.

## QA fixes after the independent frontend QA (PR #109, merged with develop and #107)

The branch now contains develop with #107 (merge commit); the acceptance script added there passes.


| Finding | Fix | Check |
|---|---|---|
| Rail buttons had a doubled accessible name at 1366 px ("Subscriptions Subscriptions"): the tooltip came from CSS `content: attr(data-label)`, which is part of the name | The button's own label is the tooltip; hidden, it sits inside the button (a click on the text is a click on the button), on hover or focus it moves out beside the rail | Unit test reads each nav button name; browser check clicks by text and by role |
| Light theme with glass: "Cloud & storage" 4.49:1 and "News & reading" 4.13:1 | Category text tones in the light theme moved one step darker (all nine, about 7:1 on white) | Rendered-pixel check with a News and a Cloud subscription: lowest 4.51:1 on the pages |
| #102: a real cancellation of a subscription still in its free trial showed no avoided charge | The status message adds "{name}: You avoided a future charge of {amount} by canceling your free trial." (TR/EN, the simulator's wording, stored price in its own currency); shown with the change, not kept on the page; a paid subscription gets no such text; a cancelled trial no longer shows the trial countdown badge | Unit tests for a trial and a paid subscription; `e2e/pr106_acceptance.py` (#102, #79/#104, #66) passes |
| The toast's status region also contained the Undo button, so it was read as part of the message ("Status changed to Cancelled.Undo") | The status region holds the message only; Undo and the timer line sit beside it in the same toast, same look | Unit test; acceptance script reads the exact message |
| #102, second QA pass on develop: cancelling from the detail panel through Edit → Status: Cancelled showed neither the avoided charge nor Undo | Status changes saved from the edit form get the same message as the row buttons ("Subscription updated. Status changed to Cancelled. {name}: You avoided a future charge of {amount} …" for a trial) and Undo, which puts back the previous status only | Unit tests for a trial and a paid subscription from the detail panel; browser check EN/TR incl. Undo |
| Found while re-checking: simulator prices on phones 4.38:1 in the light glass theme; the toast's "Undo" wrapped on long messages | Darker price ink; "Undo" stays on one line | Rendered-pixel check; screenshot |

## Final payment of a cancelled subscription

Common in subscription trackers: once a subscription is marked as cancelled, the app says that no more payments follow and when access ends. Here it uses only data that is already stored, so the API contract (v0.6.1), the backend, the database and every total stay as they are; cancelled subscriptions were already left out of the totals and the forecast (Sprint 1–2 rules).

| Where | Shown for a cancelled subscription |
|---|---|
| List row | The date label reads "Access ends" (or "Ended" once past) instead of "Renews"; the date is the stored renewal date |
| Detail panel | "No more payments" with "Access ends on {date} ({n} days left)", "… tomorrow", "… today" or "Access ended on {date}"; for a cancelled free trial "The free trial ends on {date}; no charge will be made"; plus "Cancelled subscriptions are not counted in the totals or the forecast". The facts tile shows the same date as "Access ends" |

No amount is computed: only the stored renewal date or trial end and the number of days from today (`src/lib/finalPayment.ts`). Active and paused subscriptions are unchanged. The #102 wording ("You avoided a future charge …") stays in the cancellation message only.

Checks: 200 frontend tests (5 new in `final-payment.test.tsx`), smoke 57/57, `pr106_acceptance.py`, budget and targeted regressions pass; rendered-pixel contrast lowest 4.51:1 (pages) and 4.68:1 (dialogs); axe 0 violations.

## Glass interactions (PR A)

Visual behaviour only. No API, backend, database, total, label, role, test id or row-button order changes; every effect respects *Reduce motion*, and the glass ones respect the solid-surface setting.

| # | What | Why it does not conflict with earlier work |
|---|---|---|
| 1 | Sliding pill behind the pressed option in the status filters, the Monthly/Yearly switch and the TR/EN switch | The thumb is an extra `aria-hidden` element; the buttons, their names and `aria-pressed` are unchanged |
| 2 | Clickable controls dip slightly when pressed and spring back | Clickable controls only (non-clickable cards do not move, so nothing looks clickable that is not) |
| 3 | After scrolling past the heading, the page name appears small in the top bar (desktop and tablet) | Rendered only after scrolling and `aria-hidden`; each page keeps its own `h1` |
| 6 | Calendar: hovering a day shows its payments with amounts in a glass box | Amounts are the forecast's; mouse only and `aria-hidden`, the same payments stay listed under the grid |
| 8 | Charts draw in on first view (donut, rings, forecast bars) | CSS animation to the values already in the DOM; nothing recomputed |
| 9 | Our own simple drawings in the empty list, empty month and no-suggestions states | `aria-hidden`; the existing texts and buttons stay |

Compatibility fixes made while re-running every QA script on this branch:

- **Detail panel actions** now match the row: Edit, Pause/Resume, **Mark as cancelled**, Simulate cancelling, Delete (the QA report noted that the detail panel had no direct cancel). Edit stays first and Delete last; Delete keeps its confirmation.
- **Rail buttons** carry `data-label` again as a plain attribute (used by `e2e/pr109_acceptance.py`). No CSS generated text, so each button still has one accessible name.
- **Command palette button:** its name now contains the visible shortcut ("Open command palette, Ctrl K"), WCAG 2.5.3 *Label in Name*. axe-core 4.14 reports this; 4.11 did not.
- **Undo line in the toast** sits inside the status element. It has no text and is `aria-hidden`, so the status message reads exactly as before.
- **Page transitions:** a running transition is skipped when another page is chosen or the window is resized, and none lasts longer than 600 ms. Before this, quick page changes followed by a resize could hold Chrome for about 4 s. That was measured on develop too and made the navigation case of `pr109_acceptance.py` time out at random.

QA scripts on this branch:

| Script | Result |
|---|---|
| `pr106_acceptance.py` | #102, #79/#104, #66 pass |
| `pr109_retest.py` | exit 0: #102 list, detail and paid in EN/TR, #110, #111, axe 0 violations in 20 scans, smoke |
| `pr109_acceptance.py` | All cases pass except `undo`. That historical case expects the Undo button inside `.toast`, while the later acceptance (`pr106_acceptance.py`: exact status text; `pr109_retest.py`: no button in the status element) requires it outside. The later acceptance is kept. |
| `smoke_test.py` | 57/57 |
| `budget_boundaries.py`, `targeted_regressions.py` | 4/4; #103 and #95 pass |

Frontend tests: 208 with #117 merged in (5 new here). Rendered-pixel contrast: pages 4.51:1 lowest, dialogs 4.68:1; axe-core 0 violations.

## Bottom sheet and row menu (PR B)

Two extra ways to do what the screen already offers. No API, backend, database, total, label, role, test id or row-button change.

| # | What | Compatibility |
|---|---|---|
| 4 | **Phones (≤ 620 px):** the detail panel is a bottom sheet with a handle. Pulling the handle or the title area down far enough (a quarter of the panel, at most 140 px) or flicking it closes it; a short pull springs back. | Still `role="dialog"` with the same name; the Close button, Escape, focus trap and focus return are unchanged. The handle is `aria-hidden`. Desktop and tablet keep the side panel. Buttons in the title area work as before. |
| 5 | **Row menu:** right-click, long-press (touch, 0.5 s) or the Menu key / Shift+F10 on a subscription's name opens a glass menu with *Show details, Edit, Pause/Resume, Mark as cancelled, Delete*. | The row keeps all its buttons in the same order. The menu only calls the same handlers: Delete still asks for confirmation, status changes send the same `PATCH`. WAI-ARIA menu pattern (Up/Down/Home/End, Enter, Escape and Tab close, focus goes back to the row). A long-press does not also open the detail panel, and scrolling with a finger on a row does not open the menu. |

Checks: frontend 213 tests (5 new); in Chromium the menu was opened by right-click, Shift+F10 and a real touch long-press, and the sheet was pulled with real touch events (light/dark, glass/solid, EN/TR). Menu text contrast is at least 6.31:1, axe-core reports 0 violations with the menu and the bottom sheet open, and every QA script gives the same result as for PR A.

## Settings, keyboard shortcuts and year at a glance (PR C)

No API, backend, database or total change. Existing controls, labels, roles, test ids and row-button order are unchanged.

| # | What | Compatibility |
|---|---|---|
| 7 | **Year at a glance** (Calendar page, below the month list): the 12 forecast months as small dot calendars. Days with planned payments are filled, and each month shows its number of payments. Choosing a month opens it in the calendar above. | Counts come from `GET /dashboard/forecast`; no amount is shown or computed. Each month is a button whose text gives its name ("December 2026 2 payments"). The dots are `aria-hidden`. The month title above is the existing live region. |
| 10 | **Settings panel** (gear in the top bar; on phones at the right of the logo row; also in the command palette): theme (System/Light/Dark), surfaces (Automatic/Glass/Solid), language, base currency, keyboard shortcuts, welcome tour. | Applied at once and stored in the existing keys (`sts.theme`, `sts.glass`, `sts.lang`, `sts.base`). The top-bar theme, glass, TR/EN and currency controls stay and show the same state. The panel is a modal dialog with radio groups (`fieldset`/`legend`). |
| 11 | **Keyboard shortcuts** window (`?`, the command palette or Settings) and single-key shortcuts: `N` add, `1`–`4` pages, `/` search the list, `J`/`K` next/previous row, plus the existing `Ctrl K`, `Enter`, `Shift F10`, `Esc`. | Single keys never fire while typing in a field, with Ctrl/Alt/⌘, or while a window or menu is open. `/` also works where it needs Shift (Turkish Q layout). The palette's existing "N" hint on *Add subscription* now matches a real shortcut. |

Found and fixed while checking this PR: past payments in the calendar list were dimmed with `opacity: .6`, so on solid surfaces their text fell under 4.5:1 (axe-core: 3.16:1 in light, 3.93:1 in dark). This was the case since the calendar was added; the default glass mode hid it from the automatic checks because axe cannot measure text on blurred backgrounds. They now use the muted text colour and keep the "· Past" label. axe-core then reported 0 violations on all four pages and the yearly summary, in light/dark, glass/solid, desktop and phone.

Checks: frontend 217 tests (4 new). Settings and shortcuts windows and the year map were checked in Chromium (desktop and 390 px, light/dark, glass/solid, EN/TR): axe-core 0 violations, lowest text contrast 4.84:1, and the keys worked in a real browser. The QA scripts gave the same results as for PR A and PR B.

## Installable app, print / PDF and sample data (PR D)

No API, backend, database or total change. Sample data goes through the existing `POST /subscriptions`.

| # | What | Compatibility |
|---|---|---|
| 12 | **Installable web app:** `manifest.webmanifest` (standalone, theme colour, start URL `/`) and our own icons generated from the existing logo (SVG, 192 and 512 px PNG, a 512 px maskable icon, the Apple touch icon). Chrome reports no installability or manifest errors. | **No service worker**, on purpose: the app always shows fresh data from the API and nothing is cached offline. The files are served by the existing static server (`application/manifest+json`). |
| 13 | **Print / save as PDF** (Ctrl+P, ⌘P or the command palette): a print style sheet hides the bar, buttons and menus, prints cards on white without blur and keeps cards whole on a page. A line under the page title says the print date and the currency. Printing always uses the light, solid look; the screen settings come back afterwards. | CSS `@media print` plus `beforeprint`/`afterprint`; nothing changes on screen. The date line is a CSS attribute (`data-print`), not text on screen. |
| 14 | **"Try with sample data"** on an empty account: 6 example subscriptions covering both currencies, a yearly plan, a free trial and several categories, spread over the next weeks. | Each is one normal `POST /subscriptions`; a `409` (name already there) is skipped, and any other error shows the usual banner. Names end in "(sample)" / "(örnek)" and the prices are round example figures, not current prices (the catalog keeps no prices for that reason). They are ordinary subscriptions that can be edited or deleted. |

Also: badge initials ignore a note in brackets ("Netflix (sample)" → "N", before: "N(") and keep the service's colour.

Checks: frontend 221 tests (4 new). In Chromium:
- The manifest and icons return 200 with the right types, and installability and manifest errors are empty.
- Sample data was added on new TR and EN accounts: 6 subscriptions, toast, totals from the API.
- PDFs of Dashboard, Subscriptions and Calendar were printed from light and dark screens, and the look was restored afterwards.
- axe-core reports 0 violations on the empty state, and its lowest contrast is 6.5:1.

The QA scripts gave the same results as for PR A–C.

## Smoke test in CI and Lighthouse report (PR E)

- **New workflow `.github/workflows/e2e-smoke.yml`, check "E2E smoke - real browser against the production build".** It builds the frontend and the backend, then starts them as one Node process with a fresh SQLite file (as in the Docker image). The existing `src/frontend/e2e/smoke_test.py` runs in Chromium against it (57 checks). The step screenshots and the logs are uploaded as the `e2e-smoke` artifact. It is a separate workflow, so App CI, Contract CI and their check names do not change. Before publishing, it was run from a clean checkout with the same commands and environment: 57/57 and 13 screenshots.
- **Lighthouse report** in `docs/sprint-3/evidence/lighthouse/`. It covers the Dashboard (signed in) and the sign-in page on desktop and mobile. Accessibility, best practices and SEO are 100 everywhere. Performance is 100 on desktop, 90 for the mobile Dashboard and 77 for the mobile sign-in page. The README there explains the mobile results and how to run the report again.

## Excel download next to CSV

A team member reported that the downloaded subscription CSV was not readable. A CSV is split into columns with the separators of the computer that opens it. When the app language and Excel's region differ, for example an English app with Turkish Excel (or the other way round), every row lands in one column.

- **New "Download Excel" button** (`.xlsx`) before "Download CSV". It has real cells, so Excel, Google Sheets, Numbers and LibreOffice open it the same way in any language. Prices are numbers with 2 decimals, renewal and trial dates are dates, and the header is bold, frozen and has filters. Text is stored as inline strings and never as formulas, so names such as `=HYPERLINK(...)` cannot run. The file is built in the browser (`src/lib/xlsx.ts`), with no new dependency. It contains the rows on screen, like the CSV.
- **CSV separators now follow the computer that opens the file**, not the app language. An English app on a Turkish computer writes `;` and decimal commas, so each value goes into its own column in Turkish Excel (the team's report). The browser does not expose Excel's region, so the check uses the browser languages and the time zone: Turkish if any browser language is Turkish or the clock is set to Istanbul. Other decimal-comma locales (de, fr…) also get `;`. Headers and labels still follow the app language. The UTF-8 BOM and formula neutralisation are unchanged, and `pr109_acceptance.py` keeps passing its `list_csv` case.

Checks:
- Frontend 225 tests (4 new: ZIP parts, CRC, numbers/dates/escaping, no formulas; button order, file type and name, toast; reader locale; an EN app on a Turkish computer writes `;` and `59,99`).
- In Chromium, the files downloaded in TR and EN opened with `openpyxl` and LibreOffice: localised headers and labels, numeric prices, real dates.
- axe-core 0 violations. The QA scripts gave the same results as before.

## Note on original prices (team request)

By design (US-06), changing the base currency converts the totals and charts, which come back from the API in the chosen currency. Each subscription keeps the price and currency it was entered with. The app now says this:
- **When the base currency is switched**, a status message appears for a few seconds: "Base currency: USD. Totals and charts are converted; each subscription keeps its own price and currency." It works from the top bar and from the Settings panel.
- **On the Subscriptions page**, a short note under the search and sort tools says that prices are shown as entered, in each subscription's own currency, and that the Dashboard totals are converted to the base currency.

**#137 (Pelin's review):** right after a cancel or pause, switching the base currency replaced the message that offers Undo. A message with Undo is now never replaced by the currency message; the note on the Subscriptions page still explains the rule. This is covered for both pause and cancel, and in TR and EN.

No amount is converted or computed in the UI. The note has a glass background so it keeps at least 4.5:1 on any backdrop (lowest measured 4.51:1).
## QA P2 fixes (Pelin's Chrome report, 10 December)

- **Fast page keys (2 then 3 almost at once) showed page 2.** The skipped transition for page 2 still ran its update after page 3 had been set. Each page request now gets a number, and only the newest one may change the page. Before the fix, 15 of 16 attempts in Chromium ended on the wrong page; after it, 0 of 16 on desktop (EN) and on phone (TR). Mixed sequences such as 3→2, 2→1, 4→3→2→1 and rapid clicks on the rail were also checked.
- **Tab / Shift+Tab in the row menu needed two presses.** Tab was cancelled and only closed the menu. Now focus goes back to the row and the key is not cancelled, so the browser moves on to the next or previous control in one press, as in the WAI-ARIA menu pattern. Before the fix, 8 of 8 attempts were wrong; after it, 0 of 8 on desktop and on phone.

Both are covered by unit tests that fail without the fix. Frontend 229 tests on this branch; the QA scripts gave the same results as before.

## Free trial: "First charge" (MVP validation, 13 December)

The validation saw a YouTube Premium trial with **Renews 25 Dec** on the card and a trial end of **31 Dec** in the
form. Both dates were stored as entered: payments inside a trial are free, and the forecast and calendar already skip
them. The card simply showed the stored renewal date.

- While a trial runs, the row and the detail panel now show **First charge** with the first paid payment from
  `GET /dashboard/forecast` (25 Jan in that example). No date or amount is computed in the UI. When the forecast has
  no payment in the next 12 months, or after the trial, the row shows **Renews** as before.
- The hint under "Trial ends on" says that the first charge is the first renewal on or after that date.
- Tests: `src/components/trial-first-charge.test.tsx` (EN and TR).


## Success message contrast (#161, Sprint 4)

Pelin's axe-core check on a phone (Pixel 5 emulation, 393 CSS px) found the green success message `.ok-text` (for
example "A test notification was sent to this device.") at 4.24:1: `#047857` on the dialog surface `#E2E2E7`. WCAG 2.2
AA 1.4.3 needs 4.5:1 for this 13.5 px bold text. The light theme now uses `#065F46` for `.ok-text`: 7.68:1 on white,
7.02:1 on the page background `#F3F4FF` and 5.95:1 on `#E2E2E7`. The dark theme keeps its own green (`--green-700`,
`#6EE7B7`), which is above 4.5:1 on the dark surfaces. Only the message text changes. Badges, meters and charts keep
`--green-700`.

Measured on rendered pixels as well (Chromium, Pixel 5 emulation, production build): the text was made transparent
and every pixel behind the message was compared with the text colour. The darkest glass pixel is `#CBCAD3`. Before:
3.38:1 (light). After: 4.73:1 (light) and 9.71:1 (dark). axe-core reports this element as "incomplete" (it cannot
work out a colour behind the glass), so the pixel check is the one that decides.

Test: `src/success-message-contrast.test.ts` reads the colours from `styles.css` and checks the ratios, including
`#CBCAD3`.

## Narrow screens: the signed-in header reflows (#193)

At 320 CSS px (a small phone, or a 1280 x 960 window at 400% zoom) the header controls (search, theme, notifications,
language, base currency, Sign out) needed about 346 px on a 292 px row. The phone rule kept them on one row, so the
page was 360 px wide and Sign out sat off screen (WCAG 2.2 SC 1.4.10).

- On phones (`max-width:620px`) the controls may wrap; at 320 px the base currency and Sign out move to a second row,
  in the same reading and Tab order. The column gap is 4 px minimum, so 360 px and wider phones keep a single row;
  375 px and wider look the same as before.
- The 12-month forecast's screen-reader table (`ForecastChart`) had `.sr-only` on the `<table>` itself. A table
  ignores `width:1px` and grows to its content, so with a wider fallback font (no Inter, e.g. DejaVu Sans on the CI
  runner) it made the page 326 px wide at 320 px. The hidden box is now a wrapper `<div class="sr-only">`; the table
  inside keeps its caption and table semantics.
- Tests: `src/header-reflow.test.ts` (phone rules; no `.sr-only` on a `<table>`) and two `#193` checks in
  `e2e/smoke_test.py` (320 x 800 and 320 x 240: no horizontal scroll, Sign out on screen, on top and reached by Tab
  from the currency selector).
