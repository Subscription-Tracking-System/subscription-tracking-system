# Sprint 3 Frontend Test Report

**Owner** · Pelin Yüksel (`pelinyuksel2016-gif`)

**Work items** · [#84 Frontend automated tests and coverage](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/84) · [#58 Shared unit test, coverage and regression task](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/58) · [#103 Duplicate registration](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/103) · [#95 Reminders dialog](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/95)

**Implementation commit** · `653a5cdfbd26045b11bec85e45a85551fc4c6dd5`

**Test revision** · Local `feature/sprint-3-frontend-qa` working tree on that commit, including the uncommitted frontend QA tests and coverage configuration

**Requirements baseline** · [Sprint 3 SRS v0.2 draft at `a10dbf6`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/a10dbf6/docs/sprint-3/SRS.md)

## Scope and objectives

Verify the React UI against Sprint 3 acceptance criteria and inherited Sprint 2 behaviors. The work covers forms and validation, dashboard refresh and financial presentation, budget controls, trial tracking, reminders, catalog overrides, simulation, localization, authentication, and keyboard regressions #53–#55. This report records Pelin's frontend portion of #58 and #84. Backend test ownership and results remain with Baran. See the [requirements traceability matrix](FRONTEND_RTM.md) for individual assertions, evidence, and gaps.

## Environment and test methods

| Method | Environment and scope |
|---|---|
| Local frontend automation | Windows 11, Node.js 22.23.5, Vitest 2.1.9, React Testing Library 16.3.3, jsdom 25.0.1 and the V8 coverage provider 2.1.9. Uses mocked fetch responses, callbacks, and browser notification objects as applicable. |
| Production build | `npm run build` in `src/frontend` runs TypeScript 5.9.3 type checking and Vite 5.4.21 production bundling. |
| Real browser and real API | Installed Google Chrome **158.0.8127.37** in headless mode, Playwright **1.65.2**, Python **3.12.10**, fresh browser context, en-US browser locale. Express served the production frontend on loopback with a temporary isolated SQLite database. Main viewport 1366 × 768, mobile smoke viewport 390 × 844. |
| Real browser with request interception | Chrome and Playwright as above. Only the notification settings GET was aborted for BUG-NOT-01. The dialog was subsequently reopened with interception removed. |

[Environment record](evidence/frontend-qa/environment.json) · [Existing browser smoke script](../../src/frontend/e2e/smoke_test.py)

## Results

| Check | Result |
|---|---|
| `npm test` | **127 passed, 0 failed** across 10 files. 92 existing team cases + 35 new QA cases. |
| `npm run test:coverage` | **127 passed, 0 failed**. No React `act` warnings were observed in the final run. |
| `npm run build` | **Pass**. Type checking and production bundling succeeded. |
| Existing browser smoke script with real API | **57 passed, 0 failed**. |
| Supplemental browser regression with real API | **REG-53 Pass, REG-54 Pass, REG-55 Pass**. |
| Supplemental browser fault injection | **BUG-NOT-01 Fail**. The dialog retained `aria-busy="true"` after presenting the connection error. |
| GitHub Actions on the final QA changes | **Pending**. The results above are local. Coverage configuration and reporting scope are still being coordinated with Mona. |

### Issue #79 follow-up · FE-BUD-08 (US-11)

This local follow-up uses the PR #96 QA revision `d3c624d` with the added tests. The original results above and the original browser evidence are retained. The follow-up uses the [SRS v0.6 acceptance criteria](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/e0e5cda304dfa292fd0535ad3acc29a4e0204f81/docs/sprint-3/SRS.md#L87) and the [Product Owner's boundary cases](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/79#issuecomment-7417052846).

- **Mock API · Vitest and React Testing Library:** The four parameterized cases of `FE-BUD-08 (US-11): renders $spent TRY at $percent% as $status` passed. They check the status class, displayed amounts and balance, presence or absence of the alert, accessible percentage and fill width. [Test source](../../src/frontend/src/components/features.test.tsx)
- **Real API · Chrome:** All four cases passed against the production UI and Express API on loopback with a fresh temporary SQLite database. The browser runner creates a synthetic account, sets the 1,000 TRY limit, and updates one monthly TRY subscription through the API. It checks the dashboard response on reload and the resulting card, including the computed CSS fill color. Headless Chrome 158.0.8127.108 and Playwright 1.65.2 ran with locale en-US. [Browser runner](../../src/frontend/e2e/budget_boundaries.py) · [Recorded API and DOM results](evidence/frontend-qa/FE-BUD-08/results.json)

| Monthly spend | Usage | Status class | English alert | Computed fill | Screenshot |
|---|---:|---|---|---|---|
| 790 TRY | 79% | `OK` | No alert | Green `rgb(4, 120, 87)` | [79%](evidence/frontend-qa/FE-BUD-08/budget-79.png) |
| 800 TRY | 80% | `WARNING` | You are close to your budget (80%). | Orange `rgb(217, 119, 6)` | [80%](evidence/frontend-qa/FE-BUD-08/budget-80.png) |
| 1,000 TRY | 100% | `WARNING` | You are close to your budget (100%). | Orange `rgb(217, 119, 6)` | [100%](evidence/frontend-qa/FE-BUD-08/budget-100.png) |
| 1,010 TRY | 101% | `EXCEEDED` | Budget exceeded (101%). | Red `rgb(220, 38, 38)` | [101%](evidence/frontend-qa/FE-BUD-08/budget-101.png) |

The application uses the existing horizontal budget meter. The proposed circular indicator is pending. At 101%, the visible fill stops at 100% and the accessible text reports 101%. Chrome also recorded `aria-valuenow="101"` above `aria-valuemax="100"`. That accessibility observation is separate from the four status and color results.

| Follow-up check | Result |
|---|---|
| `npm test` | **131 passed, 0 failed** across 10 files |
| `npm run test:coverage` | **131 passed, 0 failed**. Statements 98.17%, branches 91.34%, functions 94.73%, lines 98.17%. Covered and total counts match the baseline below. |
| `npm run build` | **Pass**. Type checking and production bundling succeeded. |

### Targeted follow-up for #103 and #95 · 2026-12-05

The mock API cases ran on the QA branch at PR #96 head `257f18db380eb375098a43e410aac41ea9f19af0` with the uncommitted FE-AUTH-03 test. The branch retains the original 39 QA cases and adds two language cases. The real API checks ran on an isolated production build of `develop` at `1b2e02a8896a7abf6e238cc3b40e5966297c0a09`, which contains [PR #98](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/98). Chrome 158.0.8127.108 and Playwright 1.65.2 used the loopback Express API, a fresh temporary SQLite database and synthetic accounts. SMTP and the reminder scheduler were disabled.

| Check | Method | Result and evidence |
|---|---|---|
| #103 · FE-AUTH-03 | Vitest + React Testing Library, mocked fetch | **2/2 passed.** Register sent `POST /auth/register`. A simulated `409 EMAIL_TAKEN` displayed the expected message in EN and TR, kept the registration screen open and left session storage empty. [Mock JSON](evidence/frontend-qa/FE-AUTH-03/mock-results.json) |
| #103 · FE-AUTH-03 | Chrome + real API | **Pass.** First registration returned 201. After sign-out, the exact, case-variant and space-padded addresses were rejected with `409 EMAIL_TAKEN`. The UI showed the localized error and stayed signed out. The browser trimmed the surrounding spaces, so a separate local API request also checked literal whitespace and mixed case. The original password still returned 200 and the account ID, e-mail and synthetic subscription were preserved. [Browser JSON](evidence/frontend-qa/FE-AUTH-03/browser-results.json) · [EN error](evidence/frontend-qa/FE-AUTH-03/duplicate-exact.png) · [Case variant](evidence/frontend-qa/FE-AUTH-03/duplicate-case.png) · [TR error](evidence/frontend-qa/FE-AUTH-03/duplicate-leading-and-trailing-space.png) · [Restored account](evidence/frontend-qa/FE-AUTH-03/original-account-restored.png) |
| #95 · BUG-NOT-01 post-fix | Chrome + real API with one aborted GET | **Pass.** After aborting `GET /notifications/settings`, the error was visible, `aria-busy="false"` and Save disabled. After removing the interception, closing and reopening the dialog loaded settings with HTTP 200, cleared the error and enabled Save. [Browser JSON](evidence/frontend-qa/BUG-NOT-01-post-fix/browser-results.json) · [Error state](evidence/frontend-qa/BUG-NOT-01-post-fix/settings-load-error.png) · [Recovered state](evidence/frontend-qa/BUG-NOT-01-post-fix/settings-recovered.png) |
| QA branch suite and coverage | `npm run test:coverage` | **133 passed, 0 failed** across 10 files. Statements 98.17%, branches 91.34%, functions 94.73%, lines 98.17%. |
| Production build | `npm run build` | **Pass.** QA branch frontend and the isolated develop frontend and backend all built successfully. |

The initial #103 browser run stopped before duplicate validation because the Playwright request context lacked a base URL. The runner was corrected and both cases were rerun with fresh temporary SQLite. The [initial failure JSON](evidence/frontend-qa/FE-AUTH-03/initial-runner-failure.json) and [screenshot](evidence/frontend-qa/FE-AUTH-03/initial-runner-failure.png) are retained. The initial Vite commands also hit a Windows sandbox access error before tests could start. The permitted reruns passed. Deployment validation and screen-reader announcements were outside this run.

### Issue #69 takip testi · Windows tarayıcı bildirimi · 2026-12-07

**Manuel sonuç: Fail (Windows'ta görünür bildirim).** Pelin, `http://127.0.0.1:65194/` adresinde sentetik test hesabıyla giriş yaptığını, üç test aboneliğinin arayüzde göründüğünü ve bildirim ayarlarını uyguladığını bildirdi. Ekranda bildirim balonu ve Windows Bildirim Merkezi'nde kayıt görmedi. Ücretsiz deneme için ayrı bir Chrome çağrısı ve yenilemenin görsel sonucu doğrulanamadı.

| Kontrol | Gözlem |
|---|---|
| Manuel Chrome profili · kayıtlı ayarlar | Yerel siteye bildirim izni verilmişti. Cihaz tercihi `sts.notify.browser=1`, kayıtlı hatırlatma aralığı yalnızca `1 gün önce` idi. Chrome'un yerel depolama günlüğünde `P\|SUB-8091\|2026-12-08\|2026-12-07` anahtarı vardı. `SUB-8092` ücretsiz deneme bitişine ait bir anahtar gözlenmedi. Manuel sekmenin Console kaydı doğrudan okunamadı. |
| Önceki otomatik Chrome koşusu · ödeme ve ücretsiz deneme | PR #109 adayı `9fb208f`, headless Chrome. Ödeme ve ücretsiz deneme bitişi için iki gerçek `Notification` nesnesi oluşturuldu. Yenileme yeni çağrı üretmedi. [Önceki QA yorumu](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7465431408) |
| Görünür Chrome · otomasyonla izlenen kontrollü ödeme | Chrome 158.0.8127.108, ayrı geçici profil, yerel build `ca5e2cd` ve geçici SQLite. İzin DevTools protokolüyle `granted` yapıldı. Yeni sentetik `SUB-8094` kaydını etkinleştirmeden önce tekrar engeli kaydı boştu. Doğrudan Chrome bildirimi ve uygulamanın oluşturduğu ödeme bildirimi gerçek `Notification` nesnesi döndürdü ve ikisinde de `show` olayı kaydedildi. Kontrollü koşuda Console uyarısı, Console hatası veya bildirim `error` olayı kaydedilmedi. Bu koşuda Windows balonu ya da Bildirim Merkezi için görsel gözlem alınmadı. Ücretsiz deneme bu koşuda doğrulanmadı. [Chrome olay kaydı](evidence/frontend-qa/issue-69-visible-chrome.json) |
| Tekrar engeli | Uygulama anahtarı `new Notification(...)` döner dönmez yazıyor ve aynı gün aynı anahtarı tekrar işlemiyor. Windows'taki görünürlüğü beklemiyor. Manuel ödeme kaydının mevcut anahtarı, sayfayı aynı gün yenileyerek yeniden tetiklemeyi engeller. |
| Chrome izni reddedilince | Ayrı görünür profilde izin `denied` yapılıp sayfa yenilendi. Hatırlatmalar penceresindeki tarayıcı bildirimi kutusu işaretsiz ve devre dışıydı. “Notifications are blocked in this browser. Allow them in the site settings.” metni göründü. |

**Teknik değerlendirme.** Kontrollü ödeme kaydı uygulamanın zamanlama ve gerçek Chrome API çağrısı aşamalarından geçti. Manuel koşudaki görünürlük sorununun kesin nedeni belirlenemedi. Chrome'un `show` olayı, kullanıcının Windows balonunu gördüğünü doğrulamıyor. Chrome profili ve Windows bildirim sunumu arasındaki farkı kesinleştirmek için ikisinin aynı görünür oturumda gözlenmesi gerekiyor. Ücretsiz deneme bildirimi için manuel profilde `3 gün önce` ayarının kaydedildiği ve çağrının yapıldığı doğrulanmalı. [Yayımlanan İngilizce QA yorumu](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7475572267)

### Local frontend coverage

| Metric | Covered / total | Coverage |
|---|---:|---:|
| Statements | 1,348 / 1,373 | **98.17%** |
| Branches | 686 / 751 | **91.34%** |
| Functions | 162 / 171 | **94.73%** |
| Lines | 1,348 / 1,373 | **98.17%** |

The local V8 report includes production TypeScript and TSX under `src`, including unexecuted files and `src/main.tsx`. Test files, test helpers under `src/test`, and declaration files are excluded. The local results exceed the task's 50% target. The proposed workflow in [Mona's CI PR #94](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/94) excludes `src/main.tsx`, so the figures may use different denominators. [Coverage HTML screenshot](evidence/frontend-qa/coverage-html.png) · [Machine-readable summary](evidence/frontend-qa/coverage-summary.json)

## Contribution and case accounting

| New cases | Scenario IDs | Count |
|---|---|---:|
| Monthly budget | FE-BUD-01–07 | 10 |
| Dashboard, category chart and forecast | FE-DASH-01–02, FE-CAT-01, FE-FOR-01–02 | 6 |
| CRUD and form validation | FE-CRUD-01–02, FE-VAL-01–02 | 5 |
| Session race and notifications | FE-AUTH-02, FE-NOT-01–03 | 5 |
| Trial, savings, localization, simulator and catalogue | FE-TRIAL-01, FE-SAV-01 (empty response), FE-LANG-01, FE-SIM-01, FE-CATADD-01 | 9 |
| **Total** | Parameterized inputs count as individual Vitest cases. | **35** |

Two existing team cases were extended within the original 92: **FE-AUTH-01** adds a positive assertion for the new user's subscription after switching accounts, and **FE-SAV-01** adds assertions that displaying suggestions only reads data. **FE-CUR-01** extends the previously added FE-DASH-01 EUR case with both locales and verifies that language and base currency remain independent. It is already counted in the 35.

Pelin's deliverables cover the local V8 configuration and reports, frontend QA cases, the traceability matrix, Chrome regression evidence, and the notification accessibility issue draft. #58 also includes backend and CI acceptance criteria outside this frontend handoff.

## Browser evidence

| Scenario | Expected | Actual | Result | Evidence |
|---|---|---|---|---|
| REG-53 · real API | Language changes while entered data survives. | Turkish title appeared. Name, price, currency and date were preserved. The existing smoke run also checked translation of the duplicate-name error. | **Pass** | [Form](evidence/frontend-qa/REG-53-form-tr.png) |
| REG-54 · real API | Tab and Shift+Tab wrap within the dialog. | Both boundary transitions wrapped. All 20 Tab and 20 Shift+Tab observations stayed inside. | **Pass** | [Tab](evidence/frontend-qa/REG-54-tab.png) · [Shift+Tab](evidence/frontend-qa/REG-54-shift-tab.png) |
| REG-55 · real API | Escape closes the dialog and restores its trigger focus. | No dialog remained. Focus returned to the Add subscription trigger. | **Pass** | [Restored focus](evidence/frontend-qa/REG-55-focus-restored.png) |
| BUG-NOT-01 · intercepted GET | Show the error and clear the busy state while Save stays unavailable. | Connection error visible, Save disabled, `aria-busy="true"`. Reopening after unblocking the GET loaded settings and cleared the flag. | **Fail** | [Error](evidence/frontend-qa/BUG-NOT-01-load-error.png) · [Recovery](evidence/frontend-qa/BUG-NOT-01-reopened.png) · [Issue draft](BUG-NOT-01.md) |

[Smoke log](evidence/frontend-qa/smoke.log) · [Regression DOM observations](evidence/frontend-qa/regression-results.json) · [Smoke screenshots](evidence/frontend-qa/smoke/)

The 19 original browser screenshots were visually reviewed. The retained evidence shows synthetic test data and `example.com` addresses. The selected log and JSON files contain no password, session token or private account data. The exported environment record omits local machine paths. Temporary database files and raw backend logs are outside the repository.

## Dependency audit

The frontend `npm audit --json` query reported **10 affected package entries: 3 critical, 1 high and 6 moderate**. The command returned exit code 1. Direct findings are development dependencies. Package counts include findings inherited through dependency chains and are not a count of distinct advisories.

| Severity | Package entries | Audit remediation reported |
|---|---|---|
| Critical | `vitest` (direct), `@vitest/coverage-v8` (direct), `tinypool` (transitive) | Major upgrade to Vitest and its V8 provider, reported target 5.1.2. |
| High | `vite` (direct) | Major Vite upgrade, reported target 8.4.0. |
| Moderate | `@vitest/mocker`, `esbuild`, `glob`, `minimatch`, `test-exclude`, `vite-node` (transitive) | Audit associates these fixes with the direct dependency upgrades above. |

These results describe the dependency tree, with production bundle impact unassessed. Review the major upgrades together with CI and rerun the targeted tests, full suite, coverage and build on the proposed versions. Dependencies and the lockfile were preserved during this audit. [Raw audit findings and advisory links](evidence/frontend-qa/npm-audit.json)

## Integrated frontend verification on develop

The test worktree merged develop `1b2e02a8896a7abf6e238cc3b40e5966297c0a09` into QA head `ee6ae26909d814ad341008340a7278d3370df8ce`. The tested merge commit was `cadc89d3def383577357e240f346db78c03b64b7`. The previous 133 cases, including 41 QA additions, were preserved. Develop added five catalog cases and one #95 notification case, bringing the total to 139. The merge also retained the forecast period assertion in the existing dashboard test. The prior reports and browser artifacts retain their original implementation revisions.

| Check | Integrated result |
|---|---|
| Dependency installation | `npm ci` passed using the local npm cache in offline mode. |
| `npm test` | 139 passed, 0 failed across 11 files. |
| `npm run test:coverage` | 139 passed, 0 failed. Lines and statements 98.19% (1,363/1,388), branches 91.44% (695/760), functions 94.82% (165/174). |
| `npm run build` | Passed TypeScript checks and production Vite bundling. |

The local V8 run includes `src/main.tsx`. The existing App CI frontend job explicitly excludes that entry point and enforces a 50% minimum on lines, statements, branches and functions. All four local measurements passed the same threshold with the entry point included. The merge retains the existing workflow and coverage configuration. These results are from a local worktree. GitHub Actions and the earlier browser scenarios were outside this verification run.

## Targeted UI acceptance for #4, #80 and #75

Chrome 158.0.8127.108 and Playwright 1.65.2 exercised the production build of develop `1b2e02a8896a7abf6e238cc3b40e5966297c0a09` over loopback Express with temporary SQLite and synthetic accounts. The two new Vitest cases ran on QA head `dc9f537a5f6e493528f1d4129d4876a96ae3a853` with the working-tree test additions. The catalog and forecast checks use [Sprint 3 SRS v0.6 draft at `7dbf0b2`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/7dbf0b2/docs/sprint-3/SRS.md) and the clarification implemented in [PR #100](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/100).

| Issue | Mock API | Chrome and real API |
|---|---|---|
| [#4 · US-04 TR/EN layout](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/4) | Geometry was exercised in Chrome. | **14/14 passed** for the base plan UI-01–UI-10. At 390 × 844, 768 × 1024 and 1366 × 768, the long EN/TR card, button and form-label stress cases stayed within their containers with no unintended horizontal scrolling, clipping or overlapping of inspected controls. Turkish CSS uppercase and the ten-repeat unbroken string passed at all three sizes. True desktop browser zoom reduced the CSS viewport from 782 × 904 at 100% to 391 × 452 at 200% in EN and TR. Labels and Save remained reachable through the modal's vertical scroll. Long button and label samples and the uppercase transform were applied only to the page DOM for testing. [JSON and screenshots](evidence/frontend-qa/US-04-layout/) |
| [#80 · US-14 One-click add](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/80) | **FE-CATADD-02 passed.** Search filtered results. Selection, incomplete Save, and entering details alone issued zero POSTs. Explicit Save issued one POST with the expected values. [Mock JSON](evidence/frontend-qa/FE-CATADD-02/mock-results.json) | **Pass.** Search returned the matching service and no results for an unmatched query. Computed badge contrast was 4.794:1 for Netflix and 4.620:1 for Microsoft 365. Microsoft 365 prefilled name, Software, TRY and Yearly. Price and date started blank. Explicit Save returned HTTP 201 and the subscription appeared in the list. [JSON and screenshots](evidence/frontend-qa/FE-CATADD-02/) |
| [#75 · US-10 Forecast period](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/75) | **FE-FOR-03 passed.** The period and its explanation localized together, and the first and last table months matched the displayed bounds after switching to TR. [Mock JSON](evidence/frontend-qa/FE-FOR-03/mock-results.json) | **Pass.** EN and TR displayed December 2026 through November 2027, including the current month. All 12 chart tooltip months and accessible table months matched the ordered API months in both languages. The next-payment explanation was visible in both languages. [JSON and screenshots](evidence/frontend-qa/FE-FOR-03/) |

The final `npm test` and `npm run test:coverage` runs each passed **141 tests across 11 files**, including **43 QA additions** in total. V8 reported 98.19% lines, 98.19% statements, 91.44% branches and 94.82% functions, with `src/main.tsx` included. `npm run build` passed. The integrated 139-test baseline and earlier reports and evidence remain in place.

Initial runs exposed QA setup issues. The catalog test targeted the wrong add button name and abbreviated date label, and TypeScript rejected a Playwright-only locator option in the Vitest test. The first forecast browser attempt used an empty account, where the dashboard intentionally has no forecast card. The first mobile and zoom probes evaluated form controls before scrolling them into view. The final probe scrolls to each control and still requires its text to fit, and tests whether Save can be reached. Final Chrome runs passed. No reproducible product defect was observed in the tested scope. The additional viewports in the supplementary US-04 plan and deployed-site validation were outside this run.

## PR #106 frontend acceptance · 2026-12-06

[PR #106](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/106) was open during testing. The isolated worktree combined QA parent `e80a1076ac2dba1e70216b7ae8744d6366d60341` with PR head `b101217f1f0b0308bebb7e010cec59f4ae823859` without creating a merge commit. The [SRS v0.6 draft at `7dbf0b2`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/7dbf0b2/docs/sprint-3/SRS.md) supplies US-07, US-08, US-11 and US-12. The [PO review for #79](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/79#issuecomment-7417052846) supplies the ring boundaries. Chrome 158.0.8127.108 used a production build on loopback, temporary SQLite and synthetic accounts.

| Issue | Mock API | Chrome and real API |
|---|---|---|
| [#102 · Trial cancellation](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/102) | **Pass for simulation.** FE-SIM-01 preserves both full-scenario exclusions and checks the paid-only request. FE-SIM-02 verifies EN/TR wording and the trial's original EUR amount. | **Simulator pass. Actual cancellation fail in EN and TR.** The simulator showed the exact wording for an 80 TRY future charge, hid the saving row for trial-only and showed 100 TRY in the paid-only and mixed scenarios. The actual cancellation returned HTTP 200 and persisted CANCELLED, with a generic status toast in each language. The paid cancellation retained its generic status feedback. [Browser JSON and screenshots](evidence/frontend-qa/PR106-trial/) |
| [#104 · Meter range](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/104) | **Pass.** FE-BUD-09 and the upstream boundary tests cover the numeric range and the displayed value. | **Pass.** At 101%, `aria-valuenow` changed from 101 in the [prior evidence](evidence/frontend-qa/FE-BUD-08/results.json) to 100, matching `aria-valuemax`. `aria-valuetext` stayed `101%` and both localized alerts retained the actual percentage. [Browser JSON and screenshots](evidence/frontend-qa/PR106-budget/) |
| [#79 · Budget ring](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/79) | **Pass.** Existing horizontal assertions, upstream ring boundary cases and FE-BUD-09 passed. | **8/8 passed.** In each locale the ring and horizontal meter rendered green at 79%, orange at 80% and 100%, and red at 101%. Both fills capped at 100%, with the ring center still showing the actual localized percentage. Warning behavior matched the original bar evidence. [Budget evidence](evidence/frontend-qa/PR106-budget/) |
| [#66 · Group by category](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/66) | **Pass.** FE-GROUP-01 verifies add/edit/category move/delete and toggling back to flat view. | **Pass.** Flat view remained the default. The EN and TR toggles showed the expected group membership without duplicates or missing rows after create, rename, category reassignment and delete. The empty group disappeared and the flat view was restored. [Browser JSON and screenshots](evidence/frontend-qa/PR106-groups/) |

### FE-SIM-01 expectation

On the fixed test date (30 November 2026), Apple Music's trial ends on 5 December and Spotify has no trial. The mock returns 100 TRY per exclusion, so the paid-only Spotify request returns 100 TRY, while the full request still contains both IDs. The SRS separates an avoided upcoming trial charge from paid savings. The independent real API scenario used one 100 TRY paid subscription and one 80 TRY trial. The full scenario's API difference was 180 TRY, the paid-only API saving was 100 TRY, and the UI showed 100 TRY savings alongside the 80 TRY avoided charge. Both subscriptions remained active. This supports updating FE-SIM-01 from 200 TRY to 100 TRY.

### Reproduction of the remaining #102 failure

1. Create an active subscription with a future trial end and an 80 TRY upcoming payment.
2. Open **Subscriptions**, then click **Mark as cancelled** for that subscription. Repeat with a separate trial in Turkish.
3. Observe the HTTP 200 response, **Cancelled** status and generic status toast. The SRS avoided-charge message and amount are missing on this path in both languages. In the simulator, excluding an equivalent trial shows the required message.

[English actual cancellation](evidence/frontend-qa/PR106-trial/actual-cancellation-en.png) · [Turkish actual cancellation](evidence/frontend-qa/PR106-trial/actual-cancellation-tr.png)

The initial browser attempt targeted the hidden switch input and used an HTML-only text method on an SVG. After correcting those harness issues, Chrome still exited 1 due to the two actual cancellation failures. The combined `npm test` and `npm run test:coverage` runs each passed **153 tests across 11 files**. The prior 141 cases were retained, PR #106 added nine, and local QA added three. FE-SIM-01 was updated without removing a case. V8 coverage was **98.25% lines**, **98.25% statements**, **92.14% branches**, and **95.50% functions**, including `src/main.tsx`. `npm run build` passed. [Automated verification JSON](evidence/frontend-qa/PR106-automated.json)

### Verification after merging PR #106 into develop

GitHub merged [PR #106](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/106) as `2a2077c`. The local QA branch was integrated with [develop at `ca5e2cd`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/ca5e2cd3ab8b2b36138de81d142e0146edc0280d), which also contains [PR #96](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/96). The verification used the merged source with the local QA additions.

| Check | Result |
|---|---|
| `npm test` | 153 passed, 0 failed across 11 files. The previous 141 cases, nine PR #106 cases and three local additions are present. FE-SIM-01 still expects 100 TRY in the paid-only savings row. |
| `npm run test:coverage` | 153 passed, 0 failed. V8 coverage including `src/main.tsx`: 98.25% lines and statements, 92.14% branches, 95.50% functions. |
| `npm run build` | Passed TypeScript checks and the production Vite build. |

The relevant application source is unchanged from the tested candidate. The original 18 Chrome screenshots and JSON evidence retain their original commit references. **#104, #79 and #66 passed. #102 passed in the simulator and failed during actual cancellation in EN and TR.** No new browser run was performed for this integration. The historical PR #96 diff includes the previously published CI workflow correction `f551fe8`. The local follow-up against current develop is limited to frontend tests, documentation and evidence.

## Limitations and outstanding work

- Mock API tests verify UI behavior, requests and displayed responses. Real financial calculation, persistent data isolation and SMTP delivery require their respective integration environments. The real-API smoke checks cover selected financial scenarios. Browser notifications are mocked in the component tests.
- SMTP was disabled and the scheduler was off. The smoke test verified that the test-email request was accepted and recorded by the log transport. Actual email delivery was not verified.
- BUG-NOT-01 remains open on GitHub. The browser regression passed on the local develop build containing PR #98. The original failure remains in the historical browser evidence. Screen-reader behavior has not been checked.
- The original SRS v0.2 baseline left FR numbering and catalogue prefill pending. The v0.6 draft provides the catalogue criteria used above. PR #106 implements the US-07 grouped list on the candidate. Final release sign-off remains open.
- Coordinate the coverage command and denominator with Mona and confirm the QA revision in GitHub Actions once integrated. This local evidence does not constitute deployed MVP validation or Product Owner acceptance.

## PR #109 bağımsız frontend QA · 6–7 Aralık 2026

### Test edilen aday ve otomasyon

| Kayıt | Sonuç |
|---|---|
| Develop ve PR #107 | `aba7a66` develop merge commit’i, #107 head `08549c2`. Fetch sonrası #107 kapalı ve merge edilmişti. |
| PR #109 | `af93c60`, açık. Yalnızca bu PR develop üzerine geçici worktree’de birleştirildi. |
| Uygulama adayı | `9fb208f866fab868ce892f09aa7473a9c2e7e9e6`. Ebeveynler `aba7a66` ve `af93c60`. Sonrasında çalışma ağacına QA betikleri, bir Vitest vakası ve rapor/kanıtlar eklendi. Chrome, aynı uygulama kaynaklarından üretilen production build’i kullandı. |
| `npm ci`, `npm test`, `npm run test:coverage`, `npm run build` | **Pass.** Her iki test komutunda 13 dosyada **192/192**. Build başarılı. |
| V8, `main.tsx` dahil | **%97,40 satır**, **%97,40 ifade**, **%91,15 dal**, **%89,40 fonksiyon**. Önceki satır kapsamı %98,25’ti. |
| Korunan QA tabanı | **46/46 vaka korundu.** #107’nin 153 vakasına #109’un 38’i ve 1 bağımsız hızlı başlangıç vakası eklendi. FE-SIM-01’de 100 TRY beklentisi, yalnız Spotify ve iki abonelikli istek, 80 TRY tutarı, kaçınılan ücret metni ve aboneliklere yazılmadığı kontrolleri duruyor. FE-SIM-02, FE-BUD-09 ve FE-GROUP-01 geçti. |
| Ortam | Windows üzerinde Chrome 158.0.8127.108, Playwright 1.65.2, Node.js 22.23.5. Loopback Express, izole geçici SQLite ve sentetik hesaplar. Test token’ları, dış SMTP ve zamanlayıcı kapalı. |
| Yedek doğrulaması | Eski worktree’nin Git durum kaydı ve yedeklenen 113 yerel dosyanın SHA-256 değerleri karşılaştırıldı. Önceki rapor ve kanıtlar tarihsel bölümlerinde duruyor. |

[Çıkış kodları](evidence/frontend-qa/PR109/npm-exit-codes.json) · [Kapsam JSON](evidence/frontend-qa/PR109/coverage-summary.json) · [Aday bilgileri](evidence/frontend-qa/PR109/environment.json)

### Yeni UI özellikleri

| Özellik | Durum | Doğrulama |
|---|---|---|
| Tema | Pass | Açık/koyu geçişi, yenilemede kalıcılık. Sistem temasını izleme Vitest’te geçti. |
| Cam efekti ve azaltılmış saydamlık | Pass | Cam/düz seçimi yenilemeden sonra korundu. Chrome üzerinden azaltılmış saydamlık emülasyonunda otomatik düz yüzey uygulandı. |
| Komut paleti | Pass | Ctrl+K, giriş odağı, arama, ok tuşu/Enter ve Escape. Dil ve para birimi komutları Vitest’te geçti. |
| Abonelik detay paneli | Pass | Gerçek API’den yıllık gider ve sonraki ödeme. Detay açma ve Escape. |
| Masaüstü, tablet ve mobil gezinme | Pass / Fail | 1366/768/390 px’de dört sekme açıldı ve `aria-current` güncellendi. **Fail** 1366 px’de dört düğmenin erişilebilir adı iki kez oluşuyor. Örnek `Subscriptions Subscriptions`. 768 ve 390 px’de adlar tekil. |
| Hızlı başlangıç ve katalog | Pass | Gerçek API’de Netflix seçimi, fiyat/tarih ve tek POST. Vitest’te iki hizmet, eksik alan engeli ve kısmi başarısızlıktan sonra yalnız kalan kaydın yeniden denenmesi. |
| Yıllık özet ve PNG | Pass | Özet açıldı ve kaydedilen dosyanın PNG imzası doğrulandı. |
| Yükleme iskeleti | Pass | Özet yanıtı bekletildiğinde dekoratif iskelet ve erişilebilir yükleme durumu göründü. Yanıt devam ettiğinde iskelet kalktı. |
| Arama, sıralama ve CSV | Pass | Gruplanmış gerçek liste araması ve isim sıralaması. İndirilen dosya UTF-8 BOM içeriyor ve yalnız filtrelenen satırı taşıyor. Locale ayracı ve formül nötrleştirme Vitest’te geçti. |
| Tanıtım turu | Pass | Gerçek kayıt sonrası teklif, dört adım, tamamlama ve yenilemede tekrar görünmeme. |
| Aylık/yıllık görünüm ve kategori grafiği | Pass | API değerleri 50/600 TRY. Kategori üzerine gelindiğinde ilgili dilim ve merkez bilgisi güncellendi. |
| Geri alma | Pass | Duraklatma sonrası gerçek ikinci PATCH aboneliği ACTIVE yaptı. Sayaç 7 saniye ve eylem süresi sonunda kalktı. |
| Ödeme geri sayımı | Pass | Detay paneli üç gün sonraki ödeme için geri sayımı gösterdi. |
| Animasyon ve azaltılmış hareket | Pass | Vitest sayım animasyonu ve azaltılmış hareketi kapsadı. Chrome’da azaltılmış harekette tutar doğrudan göründü. |
| Kategori ve form kontrastı | Fail / Pass | **Fail** açık tema ve cam yüzeyde `Cloud & storage` **4,4861:1**, `News & reading` **4,1253:1**, eşik **4,5:1**. Diğer örnekler geçti. **Pass** formda örneklenen üç seçimin metin kontrastı ve okların `no-repeat` ayarı. İki tema ve iki yüzeyde 28 ölçüm. |
| axe-core 4.11.1 | Pass / Blocked | Animasyonlar durduktan sonra 20 WCAG A/AA taramasında **0 otomatik ihlal**. Axe’ın kararsız bıraktığı kontrast öğeleri için kapsamlı manuel doğrulama **Blocked**. Hedeflenen kategori ve form pikselleri ayrı ölçüldü. İlk taramalarda geçiş anından kaynaklanan kontrast sinyalleri son ölçümde tekrarlanmadı. |
| #108 Figma karşılaştırması | Blocked | Repo’daki Figma bağlantısı oturumda açılamadı. Canlı tasarım ve hotspot karşılaştırması doğrulanamadı. |

[Chrome sonuçları](evidence/frontend-qa/PR109/chrome/results.json) · [Gezinme adları](evidence/frontend-qa/PR109/chrome/navigation-accessible-names.json) · [Kontrast JSON](evidence/frontend-qa/PR109/contrast/contrast.json) · [Axe JSON](evidence/frontend-qa/PR109/chrome/axe.json) · [CSV](evidence/frontend-qa/PR109/chrome/subscriptions.csv) · [PNG](evidence/frontend-qa/PR109/chrome/yearly-summary.png)

### Regresyonlar

| Kapsam | Durum | Doğrulama |
|---|---|---|
| #4 | Pass | Chrome’da EN/TR, mobil/tablet/masaüstü, uzun ve bölünmeyen metinler, gerçek %200 zoom ve form kaydetme kontrolüne erişim. |
| #53–55 | Pass | Üretim build’inde dil değişiminde ad ve fiyat korundu, Tab ve Shift+Tab modaldan çıkmadı, Escape sonrası odak açan düğmeye döndü. |
| #66 | Pass | Düz varsayılan görünüm, EN/TR gruplama, kategori değiştirme, düzenleme/silme ve arama/sıralama. |
| #79 ve #104 | Pass | İki dilde 79/80/100/101 sınırları, halka/bar renkleri, gerçek yüzde ve 100 ile sınırlanan erişilebilir değer. |
| #67, #75, #81, #82, #83 | Pass | Deneme, 12 aylık tahmin, simülatör, tasarruf ve dashboard otomasyonları. Gerçek API smoke ve hedefli tahmin çalıştırması geçti. |
| #80 | Pass | Gerçek API üzerinden katalog ön dolumu, elle fiyat/tarih, kayıt ve hızlı başlangıç. |
| #103 | Pass | Sentetik hesapla tekrarlanan e-posta kaydı ve orijinal hesapla yeniden oturum. |
| #68, #95 | Pass | Takvim smoke testi, bildirim ayarları ve hata sonrası toparlanma. |
| #69 | Pass / Not Run | Gerçek Chrome Notification API çağrısı ve yenilemede tekrar engeli **Pass**. Chrome headless oturumunda işletim sistemi bildiriminin görünmesi **Not Run**. Canlı e-posta gönderimi bu frontend çalıştırmasının kapsamında test edilmedi. |
| #102 | Fail | EN/TR gerçek liste iptali HTTP 200 ve `CANCELLED` ile sonuçlandı. Genel durum metni ve geri alma göründü. Beklenen kaçınılan ücret metni ve tutarı yok. Simülatör geçti. #109 detay paneli doğrudan iptal eylemi sunmuyor. Uygulama düzeltmesi gelmediği için detaydan iptal yeniden doğrulaması **Not Run**. |
| Genel Chrome smoke | Pass | **57/57**. |

[Smoke](evidence/frontend-qa/PR109/chrome/smoke.log) · [#4 yerleşim](evidence/frontend-qa/PR109/ui-regression/US-04-layout/browser-results.json) · [#103](evidence/frontend-qa/PR109/targeted-regression/FE-AUTH-03/browser-results.json) · [#95](evidence/frontend-qa/PR109/targeted-regression/BUG-NOT-01-post-fix/browser-results.json) · [#69 Chrome API](evidence/frontend-qa/PR109/notifications/notification-native-api.json) · [#102](evidence/frontend-qa/PR109/pr106-confirmed/PR106-trial/browser-results.json) · [Bütçe ve kategori kanıtları](evidence/frontend-qa/PR109/pr106-confirmed/)

### GitHub kaydı ve kanıtların yeniden üretimi · 7 Aralık 2026

Geçici QA klasörü artık erişilebilir olmadığı için bu paketteki ekran görüntüleri ve JSON kanıtları aynı uygulama adayı `9fb208f` üzerinde yeniden üretildi. Yeniden çalıştırmada 192/192 test, 57/57 smoke, %97,40 satır ve %91,17 dal kapsamı kaydedildi. İlk çalıştırmanın ölçümleri yukarıda yer alıyor. Figma **Blocked**. Dosyalar QA teslim ağacından uygulanacak göreli yollarla saklanıyor.

[#110 masaüstü gezinme](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/110) · [#111 kontrast](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/111) · [#109 değerlendirmesi](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/109#issuecomment-7465520557) · [#102 iptal](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/102#issuecomment-7465431132) · [#69 tarayıcı bildirimi](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7465431408)

## PR #109 sonrası bağımsız frontend retest · 7 Aralık 2026

PR #109, 7 Aralık saat 08.13'te (Türkiye saati) `develop` dalına `a464e3a` ile birleşti. `git fetch --all --prune` sonrasında temiz ayrık worktree kullanıldı. Test ortamı Windows, kurulu Chrome 158.0.8127.108, production frontend build, loopback API, geçici SQLite ve sentetik hesaplardı. SMTP ve zamanlayıcı kapalıydı. [PR #109](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/109) · [Test edilen commit](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/a464e3a)

| Kontrol | Sonuç | Kanıt |
|---|---|---|
| #102 · Liste ve ücretli abonelik, EN/TR | **Pass.** İlk ödeme öncesi deneme iptalinde sonraki ödemeyle eşleşen orijinal EUR tutarı gösterildi (€12.34 / €12,34). PATCH ile `CANCELLED` kaydedildi. Undo, `role=status` dışındaydı ve API durumu `ACTIVE` olarak geri geldi. Ücretli kayıtta denemeye özel metin görünmedi. | [EN liste](evidence/frontend-qa/PR109-retest/102-en-list.png) · [TR liste](evidence/frontend-qa/PR109-retest/102-tr-list.png) · [TR geri alma](evidence/frontend-qa/PR109-retest/102-tr-list-undo.png) |
| #102 · Detay paneli, EN/TR | **Fail.** Panelde doğrudan iptal eylemi yok. **Edit / Düzenle** üzerinden durum iptal edildi olarak kaydedildiğinde PATCH ile `CANCELLED` oldu. Her iki dilde genel güncelleme mesajı çıktı. Kaçınılan ödeme metni ve Undo sunulmadı. #102 toplam sonucu **Fail**. | [Panel eylemleri](evidence/frontend-qa/PR109-retest/102-en-detail-actions.png) · [EN sonuç](evidence/frontend-qa/PR109-retest/102-en-detail.png) · [TR sonuç](evidence/frontend-qa/PR109-retest/102-tr-detail.png) |
| #102 · Simülatör | **Pass.** EN/TR’de yalnız denemede kaçınılan 80 TRY gösterildi ve tasarruf satırı yoktu. Ücretli ve karma tasarruf 100 TRY kaldı. Karma senaryoda API farkı 180 TRY idi ve iki aboneliğin durumu `ACTIVE` kaldı. | [Karma senaryo](evidence/frontend-qa/PR109-retest/simulator-mixed.png) |
| #110 · Gezinme | **Pass.** Chrome erişilebilirlik ağacında EN ve TR’de 1366, 768 ve 390 px’de dört düğmenin adı birer kez oluştu. Tab ve Shift+Tab sırası, Enter ve Space ile etkinleştirme, sayfa başlıkları ve `aria-current` doğrulandı. Önceki EN erişilebilirlik görüntüsü JSON’da saklandı. | [EN 1366 px](evidence/frontend-qa/PR109-retest/110-en-1366.png) · [TR 390 px](evidence/frontend-qa/PR109-retest/110-tr-390.png) |
| #111 · Kontrast | **Pass.** Önceki dört abonelik fikstürü ve aynı Chrome piksel yöntemiyle açık camda Cloud & storage **4,4861 → 6,0846:1**, News & reading **4,1253 → 5,7407:1**. Koyu camda sırasıyla **9,8899:1** ve **11,2761:1** korundu. Dokuz kategori, iki tema ve iki yüzeydeki 36 ek örneğin hepsi 4,5:1 eşiğini geçti. En düşük değer **5,2576:1**. | [Karşılaştırma ekranı](evidence/frontend-qa/PR109-retest/contrast-comparable/111-light-glass-news.png) |
| axe-core 4.11.1 | **Pass (otomatik bulgular).** 20 taramada 0 otomatik ihlal. Her taramada `color-contrast` eksik sonuç verdi. Kategori kontrastı işlenen piksellerden ayrıca ölçüldü. | [Axe JSON](evidence/frontend-qa/PR109-retest/axe/axe.json) |
| Canlı Figma karşılaştırması | **Blocked.** Canlı dosya ve hotspot davranışı doğrulanamadı. | [Figma dosyası](https://www.figma.com/design/Oc6ndiEg7g6wfcoTY17YiO/Subscription-Tracking-System---Sprint-2-Prototype?node-id=0-1) |

[Chrome retest JSON](evidence/frontend-qa/PR109-retest/browser-results.json) · [Önceki QA adayı](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/109#issuecomment-7465520557)

`npm ci` ve `npm run build` tamamlandı. `npm test` ve `npm run test:coverage` **196/196**, mevcut Chrome smoke **57/57** geçti. Smoke içindeki mevcut test e-postası adımı yerel log taşıyıcısını kullandı. Ayrı backend veya e-posta teslimatı test paketi çalıştırılmadı. Önceki 47 QA vakası korundu. Önceki aday ve teslim klasöründeki test bildirimleri karşılaştırıldı ve eksik Quick Start kısmi hata sonrası yeniden deneme vakası geri alındı. CSV testinde URL stub’ı kaldırılmadan gecikmeli temizliğin tamamlandığı doğrulandı. [Vaka karşılaştırması](evidence/frontend-qa/PR109-retest/suite-retention.json) · [QA test yaması](../../src/frontend/src/components/refresh.test.tsx) · [Smoke günlüğü](evidence/frontend-qa/PR109-retest/smoke/smoke.log)

| V8 kapsamı | Oran | Kapsanan / toplam |
|---|---:|---:|
| Satır | %97,45 | 2261 / 2320 |
| İfade | %97,45 | 2261 / 2320 |
| Dal | %91,63 | 1183 / 1291 |
| Fonksiyon | %89,40 | 270 / 302 |

[V8 kapsam JSON](evidence/frontend-qa/PR109-retest/coverage-summary.json) · [Vitest kapsam günlüğü](evidence/frontend-qa/PR109-retest/frontend-test-coverage.log)

[İngilizce #102 taslağı](evidence/frontend-qa/PR109-retest/github-102-draft.md) · [İngilizce #110 taslağı](evidence/frontend-qa/PR109-retest/github-110-draft.md) · [İngilizce #111 taslağı](evidence/frontend-qa/PR109-retest/github-111-draft.md)

## PR #114 · #102 bağımsız son retest · 7 Aralık 2026

**Sonuç: Pass, PR #114 adayı `477ef13`.** Bu sonuç, `a464e3a` üzerindeki önceki detay akışı Fail kaydından sonra alınmıştır. PR #114, `develop` hedefli ve açık. QA teslim PR’ı #112 de açık. Testler PR #114’ün ayrık worktree’sinde, Windows’ta kurulu Chrome 158.0.8127.108, production frontend build, yerel API, geçici SQLite ve sentetik hesaplarla yapıldı. Backend fikstürü önceki aynı kaynak sürümünden kullanıldı. [PR #114](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/114) · [Test edilen commit](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/477ef13) · [PR #112](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/112)

| Kontrol | Sonuç |
|---|---|
| Deneme · Detay → Düzenle → İptal edildi, EN/TR | **Pass.** İlk ödeme öncesinde `CANCELLED` API’de doğrulandı. Kaçınılan gelecek ödeme mesajı bir sonraki planlı ödemeyle eşleşen orijinal EUR tutarını gösterdi (€12.34 / €12,34). Undo, `role=status` dışında yer aldı. Yalnızca durum `ACTIVE` olarak geri geldi, aynı formda yapılan ad değişikliği korundu. |
| Deneme · listeden iptal, EN/TR | **Pass.** Aynı mesaj ve EUR tutarı, `CANCELLED` ve Undo sonrası `ACTIVE` doğrulandı. |
| Ücretli · liste ve detaydan düzenleme, EN/TR | **Pass.** `CANCELLED` kaydedildi ve deneme mesajı görünmedi. Undo `ACTIVE` durumunu geri yükledi. |
| Simülatör | **Pass.** Sadece denemede 80 TRY kaçınılan ödeme gösterildi ve tasarruf satırı yoktu. Ücretli ve karma senaryolarda gösterilen tasarruf 100 TRY kaldı. Simülasyon abonelik durumlarını değiştirmedi. |

[Chrome JSON](evidence/frontend-qa/PR114-retest/browser-results.json) · [EN düzenleme sonucu](evidence/frontend-qa/PR114-retest/102-en-detail.png) · [TR düzenleme sonucu](evidence/frontend-qa/PR114-retest/102-tr-detail.png) · [EN geri alma](evidence/frontend-qa/PR114-retest/102-en-detail-undo.png) · [TR geri alma](evidence/frontend-qa/PR114-retest/102-tr-detail-undo.png)

`npm test` ve `npm run test:coverage` **198/198** (13 dosya), `npm run build` başarılı. #112’deki önceki **47 QA vakası** korundu. Önceki test bildirimlerinin tamamı karşılaştırıldı ve adayın iki yeni testi de çalıştı. V8 kapsamı **%97,46 satır**, **%97,46 ifade**, **%91,91 dal**, **%90,09 fonksiyon**. [Test sürekliliği ve kapsam JSON](evidence/frontend-qa/PR114-retest/validation.json) · [İngilizce #102 yorum taslağı](evidence/frontend-qa/PR114-retest/github-102-draft.md)

## Sprint 3 nihai frontend QA · birleşik develop · 7 Aralık 2026

[PR #114](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/114), `3e93698` ile ve [PR #112](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/112), `e4a55ad` ile `develop` dalına birleşti. İki birleşmenin de bulunduğu [`e4a55ad` commit’i](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/e4a55ad97816d7590d1efb8ef158e899c6b26edf) temiz, ayrık worktree’de doğrulandı. Windows’ta kurulu Chrome 158.0.8127.108, production frontend build, loopback ve geçici SQLite kullanıldı. Backend fikstürünün kaynakları önceki derlemeyle aynıydı. SMTP ve e-posta zamanlayıcısı kapalıydı.

| Kontrol | Birleşik develop sonucu |
|---|---|
| Kurulum, paket ve build | `npm ci` ve `npm run build` başarılı. |
| Vitest ve V8 | `npm test` ve `npm run test:coverage` **198/198** test, 13 dosya. Son adayla 13 test dosyasının içeriği karşılaştırıldı. Önceki 47 QA vakası korundu. |
| Kapsam | Satır **%97,46** (2272/2331), ifade **%97,46** (2272/2331), dal **%91,83** (1192/1298), fonksiyon **%90,09** (273/303). Bu değerler birleşik commit’in kendi koşusundan. |
| Chrome smoke | **57/57 Pass.** Mevcut test e-postası UI adımı yerel log taşıyıcısıyla çalıştı. Ayrı e-posta teslimatı testi yapılmadı. |
| #102 · İptal | **Pass.** EN/TR’de deneme ve ücretli kayıtlar hem listeden hem Detay → Düzenle yoluyla iptal edildi. Denemede mesaj sonraki ödemeyle eşleşen EUR tutarını (€12.34 / €12,34) gösterdi. API `CANCELLED` durumunu kaydetti. Undo durum mesajının dışında yer aldı, yalnızca durumu `ACTIVE` olarak geri yükledi ve kaydedilmiş ad değişikliğini korudu. Ücretli kontrolde deneme mesajı çıkmadı. Simülatörde yalnız deneme için 80 TRY kaçınılan ödeme, ücretli ve karma senaryoda 100 TRY tasarruf doğrulandı. |
| #110 · Gezinme | **Pass.** Chrome erişilebilirlik ağacında EN/TR ve 1366, 768, 390 px kombinasyonlarında dört düğmenin her biri tek erişilebilir ad taşıdı. Klavye odağı, etkinleştirme ve `aria-current` doğrulandı. |
| #111 · Kontrast | **Pass.** Açık camda Cloud & storage **6,0846:1**, News & reading **5,7407:1**. Dokuz kategori için 36 örnek 4,5:1’i geçti. En düşük değer **5,2576:1**. Axe 20 taramada sıfır otomatik ihlal bildirdi; taramaların eksik kontrast kontrolleri piksel ölçümüyle değerlendirildi. |
| CI | [App CI](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47789697324) ve [Contract CI](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47789697257) başarılı. |

[Chrome JSON ve karşılaştırmalar](evidence/frontend-qa/DEVELOP-e4a55ad/browser-results.json) · [Ekran görüntüleri](evidence/frontend-qa/DEVELOP-e4a55ad/) · [Smoke günlüğü](evidence/frontend-qa/DEVELOP-e4a55ad/smoke/smoke.log) · [Test ve kapsam özeti](evidence/frontend-qa/DEVELOP-e4a55ad/validation.json)

**Release değerlendirmesi.** Doğrulanan frontend kapsamı içinde yeni bir release engeli bulunmadı. #69’un manuel Windows bildirimi **Fail** ve canlı Figma karşılaştırması **Blocked** olarak açık kalıyor. Windows balonu bu koşuda yeniden gözlemlenmedi. SRS, Windows tarayıcı bildirim görünürlüğünü sürüm sınırlaması olarak belgeliyor. `npm ci` geliştirme bağımlılıkları dahil ağaçta 10 bulgu bildirdi; `npm audit --omit=dev` frontend üretim bağımlılıkları için 0 bulgu verdi. [#69 manuel kanıtı](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7475572267) · [SRS sınırlaması](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/6a49e3887498ebf31e8c2c008d0fc7e479dbe2f2)
