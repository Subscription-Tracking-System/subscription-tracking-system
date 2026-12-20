# Sprint 3 Frontend Requirements Traceability Matrix

## Kapanış takibi · 12 Aralık 2026 · bf79d20

| Alan | Güncel sonuç | Kanıt |
|---|---|---|
| GitHub | Kontrol sırasında develop ve #133 HEAD aynıydı. #84 ve #68 teslim edildi. #80, #66, #4 mevcut yorumları yeterli. #83, #82, #81, #75, #67 yalnız frontend kapsamında incelendi. | [#84](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/84#issuecomment-7657293972) · [#68](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/68#issuecomment-7657294411) |
| WCAG AA kontrast | Önceki 20 eksik axe sonucunun 736 hedefi incelendi. Chrome 158 ölçümü 24 Pass, 0 Fail, 712 Not Verified. Tam uygunluk teyit edilmedi. | [Satırlar](closure-bf79d20/verification/decisions.csv) · [Gruplar](closure-bf79d20/verification/groups.csv) |
| #69 · Windows ödeme hatırlatması | Bildirim merkezi **PASS**, abonelik adı **PASS**, banner **Not Verified**. Pelin, görünür Chrome oturumunda 13 Aralık vadeli QA69-3850b7 ödemesini Windows bildirim merkezinde doğru adla gördü. Önceki manuel FAIL tarihsel kayıt olarak korundu. | [Gözlem](closure-bf79d20/windows69/3850b7-observation.md) · [Chrome olayları](closure-bf79d20/windows69/3850b7.jsonl) · [Önceki FAIL](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7475572267) |
| #69 · Aynı gün tekrar engeli | **PASS**. İlk oturum kapanmıştı. Ayrı headless Chrome 158.0.8127.108 oturumunda QA69-dedup-977e55 için ilk çağrı 1, yenilemeden sonra günlük kayıt okuması 1, 5 saniyede ek çağrı 0. İzin ve kayıt değişmedi. Windows görünürlüğü bu koşuda ölçülmedi. | [İzole SQLite ve yerel production build kaydı](closure-bf79d20/windows69/dedup-977e55.jsonl) |
| Manuel takip | #69 açık. Banner, Figma sürümü ve Excel virgüllü doğrudan açma kontrolü bekliyor. | [Yöntem ve adımlar](closure-bf79d20/README.md) |

### Bağımsız doğrulama · 12 Aralık 2026 · bf79d20

[Furkan’ın #133 incelemesi](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/133#pullrequestreview-6315017503) aynı commit üzerinde frontend 239/239, backend 324/324 (memory ve SQLite), production smoke 57/57 ve contract kontrollerinin geçtiğini bildiriyor. Furkan, Pelin’in betikleriyle odak, gezinme ve boyut değişiminde 0 uyumsuzluk, CSV/XLSX ayraçlarında doğru sonuç ve döviz değişiminde 8/8 Undo kaydetti. Bu sonuçlar bağımsız ekip kanıtıdır. Masaüstü Excel’de CSV’nin doğrudan açılması ayrıca doğrulanmalı.

[#69 yayımlanan sonuç](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7659083672) · [Pelin’in onayı](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/133#pullrequestreview-6313096908) · [Test özeti](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/133#issuecomment-7652482830)

## PR #133 · 12 Aralık 2026 · Güncel frontend matrisi

### DevOps doğrulamaları · 12 Aralık 2026 · bf79d20

Mona’nın bildirdiği sonuçlar yerel frontend koşusundan ayrıdır. Aşağıdaki tarihsel kayıtlardaki güvenlik ve canlı reset e-postası bekleme durumlarını günceller.

| İzlenen alan | DevOps sonucu | Kaynak (TSİ) |
|---|---|---|
| #133 güvenlik | Gitleaks 11/11 bulgu gerekçeli kapatıldı, açık bulgu yok. Production JWT sırrı yenilendi. Render yeniden dağıtımı, test token’ının reddi ve normal hesap erişimi doğrulandı. | [Mona · 16.40](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/133#issuecomment-7652590453) |
| #139 canlı SMTP | Render üzerinde Brevo ile TR/EN reset e-postası teslimi, bağlantı, formlar, şifre değişimi, eski şifrenin reddi, yeni giriş ve aboneliklere erişim başarılı. | [Mona · 18.57](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/139#issuecomment-7654928722) |
| #69 ödeme hatırlatması | Önceki ayrı canlı doğrulamada 1/3/7 gün otomatik teslim başarılı. Windows banner görünürlüğü açık. | [Mona · #69](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7462102150) |

[Arşiv ve geçmiş](closure-bf79d20/README.md) · [CI kaydı](evidence/frontend-qa/2026-12-12/pr133-bf79d20/github-ci.json)

### Nihai yerel ölçümler

Node 22.22.0, Windows Chrome 158.0.8127.108, izole SQLite ve yerel API kullanıldı. Mobil sonuçlar Chrome emülasyonudur.

| İzlenen gereksinim | Sonuç | Kanıt |
|---|---|---|
| #84 · Frontend regresyon | 14 dosya, 239/239 Vitest. Statements %97,64 · branches %90,42 · functions %88,97 · lines %97,64 | [Test](evidence/frontend-qa/2026-12-12/pr133-bf79d20/frontend-test.log) · [V8](evidence/frontend-qa/2026-12-12/pr133-bf79d20/coverage-summary.json) |
| #139 · Parola sıfırlama | 40/40 Chrome. #140 StrictMode 4/4 + production 4/4. #141 aktif oturum 4/4 | [Temel](evidence/frontend-qa/2026-12-12/pr133-bf79d20/password-reset/results.json) · [Ek](evidence/frontend-qa/2026-12-12/pr133-bf79d20/password-reset-supplement/results.json) |
| #133 · Production | Build başarılı, Chrome smoke 57/57 | [Build](evidence/frontend-qa/2026-12-12/pr133-bf79d20/frontend-build.log) · [Smoke](evidence/frontend-qa/2026-12-12/pr133-bf79d20/smoke/run.log) |
| #137 · Undo | 8/8 geri yükleme ve 8/8 süre kontrolü | [Chrome](evidence/frontend-qa/2026-12-12/pr133-bf79d20/undo/results.json) |
| #132 · Son hedef | 80/80 + 16/16 | [Ardışık](evidence/frontend-qa/2026-12-12/pr133-bf79d20/navigation/targeted-results.json) · [Yakın eşzamanlı](evidence/frontend-qa/2026-12-12/pr133-bf79d20/rapid-keyboard/targeted-results.json) |
| #120 · Satır menüsü odağı | Tab ve Shift+Tab 8/8 | [Odak](evidence/frontend-qa/2026-12-12/pr133-bf79d20/navigation/targeted-results.json) |
| #110 · Ad ve #111 · Kontrast | 6/6 ad grubu, 36/36 ve 16/16 kontrast ölçümü | [Chrome](evidence/frontend-qa/2026-12-12/pr133-bf79d20/a11y/browser-results.json) |
| Erişilebilirlik | axe-core 4.11.1 ile 20 tarama, 0 ihlal, 20 eksik color-contrast sonucu | [axe](evidence/frontend-qa/2026-12-12/pr133-bf79d20/a11y/axe/axe.json) |

## Önceki adaylara ait tarihsel kayıtlar

Aşağıdaki bölümler bf79d20 içindeki eski sonuçları ve o tarihteki açık işleri korur. Güncel değerlendirme üstte yer alır.

Baseline: [Sprint 3 SRS v0.2 draft, `a10dbf6`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/a10dbf6/docs/sprint-3/SRS.md). Sprint 2 requirements follow the [UI–API integration map](../sprint-2/ui-api-integration-map.md). Results refer to the local QA suite on implementation commit `653a5cd` and the associated [test report](TEST_REPORT.md).

## Current verification status · 2026-12-11

| Check | Status on the current revision |
|---|---|
| #130 / PR #131 · Exports | **5/5 CSV and 5/5 XLSX Pass** on `7506ffd`. Chrome downloads and file structure verified. Automatic opening in comma-configured Excel **Not Run**. [Export evidence](evidence/frontend-qa/2026-12-11/develop/exports/export-currency-results.json) |
| US-06 / PR #135 · Currency note | **2/2 Pass**, EN/TR. Localized toast, persisted list note, converted dashboard total and unchanged original API/list prices verified. [Currency evidence](evidence/frontend-qa/2026-12-11/develop/exports/export-currency-results.json) |
| US-06 / #137 · Currency switch during Undo | **8/8 Pass** on `7506ffd`, EN/TR cancel/pause with/without a currency switch. Undo remained available at approximately 5.5 s and restored ACTIVE via HTTP 200. Natural expiry measured 7003.2–7009.8 ms in 8/8 repeated checks. The earlier **Fail** remains recorded for `1e15a06`. [Undo results](evidence/frontend-qa/2026-12-11/develop/undo/results.json) · [Published #137 retest](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/137#issuecomment-7617808028) |
| #132 and #120 / PR #136 · Navigation and keyboard focus | **Pass** on `7506ffd`. Last destination correct in 16/16 near-simultaneous native key pairs and 80/80 sequential pairs. Row-menu Tab and Shift+Tab **8/8**. [Near-simultaneous inputs](evidence/frontend-qa/2026-12-11/develop/rapid-keyboard/targeted-results.json) · [Focus and sequential inputs](evidence/frontend-qa/2026-12-11/develop/navigation/targeted-results.json) |
| #128 · View Transition and viewport resize | **0/24** page errors on `7506ffd`. [Chrome evidence](evidence/frontend-qa/2026-12-11/develop/navigation/targeted-results.json) |
| Frontend regression and coverage | `7506ffd`: Vitest **231/231**, Chrome smoke **57/57** and production build passed. V8 lines/statements **97.58%**, branches **90.30%**, functions **88.65%**. [Develop coverage](evidence/frontend-qa/2026-12-11/develop/coverage-summary.json) · [Chrome smoke](evidence/frontend-qa/2026-12-11/develop/smoke/run.log) |
| PR #133 · Release integration | **Blocked** by an add/add conflict in the Sprint 2 Figma review notes. Develop CI passed. The combined main candidate is pending. |
| #138 / PR #139 · Password reset | **Request Changes** submitted on `73290e8`. Chrome **32/40 Pass**, Vitest **237/237**. Development StrictMode and signed-in request-new-link recovery each failed **4/4**. Production reset-form entry passed **4/4**. [Chrome matrix](evidence/frontend-qa/2026-12-11/pr139/password-reset/results.json) · [#140 StrictMode](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/140) · [#141 signed-in recovery](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/141) · [Published review](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/139#pullrequestreview-6297174069) |
| PR #139 · Backend lifecycle and SMTP | Old-session invalidation and concurrent reset lifecycle are [backend QA handoff items](evidence/frontend-qa/2026-12-11/pr139/backend-qa-handoff-en.md). Live SMTP **Not Run** in frontend QA. |
| #69 / live Figma / comma-configured Excel | Manual Windows banner **Fail**, live Figma **Blocked**, automatic CSV open in comma-configured Excel **Not Run**. Historical evidence preserved. |

[Independent retest and review](TEST_REPORT.md#bağımsız-frontend-retest--11-aralık-2026)

The first parallel coverage attempts passed 228/231 on develop and 236/237 on PR #139. The passing coverage runs used one worker and a 15 s per-test timeout. The QA delivery branch passed 231/231 with the same coverage totals and a successful frontend production build. [Coverage run details](TEST_REPORT.md#bağımsız-frontend-retest--11-aralık-2026) · [QA delivery coverage](evidence/frontend-qa/2026-12-11/develop/qa-branch-verification/coverage-summary.json)

**Mock API** covers React behavior with fixture responses. **Real API** refers to the local Express and SQLite browser runs. **Intercepted request** means Chrome was running against the real application while Playwright aborted the selected GET. Pass refers to the named assertion or check. The last column records unverified acceptance criteria and evidence boundaries.

The #103 and #95 follow-ups use [Sprint 3 SRS v0.6 draft](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/e0e5cda304dfa292fd0535ad3acc29a4e0204f81/docs/sprint-3/SRS.md). FE-AUTH-03 mock evidence uses QA head `257f18d` plus the new parameterized test. Both Chrome follow-ups use develop `1b2e02a` and temporary SQLite. See the [test report](TEST_REPORT.md#targeted-follow-up-for-103-and-95--2026-12-05) for details.

**Integrated suite on develop.** The merge at `cadc89d3def383577357e240f346db78c03b64b7` combines QA head `ee6ae26` and develop `1b2e02a`. The 133 previous cases remain, including all 41 QA additions. Five catalog cases and the upstream #95 case bring the total to **139 passed**. The existing US-10 dashboard test also retains develop's forecast period assertion. The US-14 catalog cases exercise catalog search and display-color contrast. For US-09, the upstream #95 test checks the busy state and disabled Save control after a failed load, and FE-NOT-03 retains its request and reopen assertions. Local V8 coverage includes `src/main.tsx` and passed the 50% threshold on all four metrics. The existing App CI workflow excludes that entry point in its coverage command. [Integrated verification and coverage](TEST_REPORT.md#integrated-frontend-verification-on-develop)

The targeted follow-up for #4, #80 and #75 uses the US-04 base plan and [SRS v0.6 at `7dbf0b2`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/7dbf0b2/docs/sprint-3/SRS.md) for US-14 and US-10. The two new mock cases ran on QA head `dc9f537` with working-tree additions, bringing the suite to **141 passed**. The browser checks ran on develop `1b2e02a`. [Test report and coverage](TEST_REPORT.md#targeted-ui-acceptance-for-4-80-and-75)

The PR #106 Chrome evidence uses candidate `b101217` combined with QA head `e80a107`. After PR #106 merged, the local follow-up was integrated onto develop `ca5e2cd` and the full frontend suite passed **153/153** with the FE-SIM-01 paid-only expectation of 100 TRY. The original browser outcomes apply to the unchanged implementation: #104, #79 and #66 passed, and #102 passed in the simulator and failed during actual cancellation. [SRS v0.6 draft](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/7dbf0b2/docs/sprint-3/SRS.md) · [Post-merge verification](TEST_REPORT.md#verification-after-merging-pr-106-into-develop)

| Requirement | Acceptance behavior | Test source and case | Observed result | Limit or follow-up |
|---|---|---|---|---|
| US-01 · NFR-USA-01/02 | Switch TR/EN, preserve preference and form state, localize visible errors. | [App.test.tsx](../../src/frontend/src/App.test.tsx) · `re-renders in Turkish without a reload, persists the choice and sends tr-TR`; `FE-LANG-01: translates visible price and renewal-date validation messages both ways`. [i18n coverage.test.tsx](../../src/frontend/src/i18n/coverage.test.tsx) · `shows no English text after switching to TR`; `shows no Turkish text after switching back to EN`. | **Pass · mock API.** Turkish UI and request language, both directions for validation text, and remaining foreign-language strings on visited screens. **Pass · real API** for stored language after reload. | The language sweep excludes shared, short and interpolated strings from its heuristic. Budget and form interpolation have separate assertions. |
| US-02 · US-05 | Add, edit, delete or cancel subscriptions and refresh list and summary. | [App.test.tsx](../../src/frontend/src/App.test.tsx) · `posts numeric price + UTC date, then refetches list and summary`; `FE-CRUD-01 (US-02, US-05): refreshes the list and dashboard after an edit and a deletion`; `FE-CRUD-02: marks a subscription as cancelled and keeps it in the list`. | **Pass · mock API.** Numeric price and UTC date, edited row, removed row, exact refresh endpoints, and cancellation PATCH with visible status. **Pass · real API** for CRUD, pause/resume and cancellation in the smoke log. | Scope is the exercised flows and statuses. |
| US-03 · Dashboard | Render the latest monthly total and active count. Handle empty data and recover from a load failure. | [App.test.tsx](../../src/frontend/src/App.test.tsx) · `shows the API total in the selected base currency and sends Bearer + Accept-Language`; `FE-DASH-01 (US-03): offers to add the first subscription when the dashboard is empty`; `FE-DASH-02: retries the failed dashboard request and displays the recovered summary`. | **Pass · mock API.** Correct fixture total and count, empty-state action, connection alert, Retry and recovered total. **Pass · real API** for empty state, totals and status changes. | Real calculations verified for selected smoke data. |
| US-04 · Layout · #4 | Preserve readability of cards, buttons and form labels in TR and EN across the base plan viewports. | [Base layout plan](../us-04-ui-layout-test-plan.md) · [Chrome acceptance runner](../../src/frontend/e2e/ui_acceptance.py). | **Pass · Chrome + real API, 14/14.** EN/TR long text at 390 × 844, 768 × 1024 and 1366 × 768, Turkish uppercase and unbroken text at each size, and real 200% desktop browser zoom in both locales. [JSON and screenshots](evidence/frontend-qa/US-04-layout/) · [Original mobile smoke screenshot](evidence/frontend-qa/smoke/13-mobile-list.png) | Long button/form labels and casing used test-only DOM fixtures. Supplementary viewport sizes were outside this run. |
| US-06 · NFR-USA-03 | Render selected currency using the selected locale, with independent preferences. | [App.test.tsx](../../src/frontend/src/App.test.tsx) · `FE-DASH-01 / FE-CUR-01 (US-03, US-06): displays EUR independently of the selected language`. [money.test.ts](../../src/frontend/src/lib/money.test.ts) · `tr-TR + TRY`, `en-US + USD`, `tr-TR + USD`, `en-US + TRY`. | **Pass · mock API/unit.** EUR separator changes and language/base preferences remain independent. **Pass · real API** for TRY/USD/EUR totals and rounding in the smoke log. | The browser smoke uses the release's fixed rates. |
| NFR-USA-04 | Identify invalid fields, prevent invalid writes, preserve input on 400/409 and allow correction. | [App.test.tsx](../../src/frontend/src/App.test.tsx) · `FE-VAL-01 (NFR-USA-04): focuses the first invalid field without sending a write`; `FE-VAL-02: preserves form inputs and saves after correcting HTTP $status` (400, 409). | **Pass · mock API.** First invalid field receives focus, no invalid write, entered values survive errors, corrected POST succeeds. **Pass · real API** for required field errors, focus and duplicate message. | API validation rules are exercised only for the sample cases in the browser smoke. |
| US-07 | Display category names, amounts and percentages, refreshing after subscription changes. | [features.test.tsx](../../src/frontend/src/components/features.test.tsx) · `FE-CAT-01 (US-07): displays category amounts and shares after subscription writes`. | **Pass · mock API.** Legend updates after add/edit/delete. **Pass · real API** for Music and Software categories in the smoke data. [Dashboard](evidence/frontend-qa/smoke/09-features-dashboard.png) | The draft's grouped-subscription-list interpretation is pending clarification. Mock responses do not establish server aggregation correctness. |
| US-07 · #66 | Switch between flat and category-grouped views and keep membership current after writes. | FE-GROUP-01 and the PR #106 [browser runner](../../src/frontend/e2e/pr106_acceptance.py). | **Pass · mock and real API.** Add, edit, move and delete updated group membership. Chrome also verified EN/TR and exactly one row per record. [Browser JSON](evidence/frontend-qa/PR106-groups/browser-results.json) | The grouped view is verified on the candidate. The preceding chart evidence is historical. |
| US-08 | Edit or remove a trial and update its row and reminder. Show appropriate date boundaries. | [features.test.tsx](../../src/frontend/src/components/features.test.tsx) · `FE-TRIAL-01 (US-08): updates the trial badge and reminder after editing, then removes both`; `FE-TRIAL-01: displays the supported trial behavior for $age` (today, past). | **Pass · mock API.** Tomorrow and today appear, past trial indicators are hidden, and removed trials disappear without removing the payment reminder. **Pass · real API** for trial badge and upcoming trial reminder. | Additional time zone and day-transition cases remain unverified. |
| US-08 / US-12 · #102 | Separate avoided trial charges from paid savings and show the correct amount and wording when cancelling. | FE-SIM-01/02 and [Chrome verification](evidence/frontend-qa/PR106-trial/browser-results.json). | **Pass** in the simulator in EN/TR. **Fail** for actual cancellation in EN/TR. The status changes, but the avoided-charge message is absent. | See the reproduction in the report. |
| US-09 · Calendar and reminders | Associate upcoming payments with the correct dates and show reminders at selected offsets. | [features.test.tsx](../../src/frontend/src/components/features.test.tsx) · `shows the month grid with payments and moves between months`; `reminds about payments in the next 7 days and an ending free trial`. [notifications.test.tsx](../../src/frontend/src/components/notifications.test.tsx) · `FE-NOT-01 (US-09): shows a payment three days away and skips unselected reminder days`. | **Pass · mock API and Notification.** Correct calendar cell and only the selected three-day notification. **Pass · real API** for the selected calendar payment and in-app reminders. [Calendar evidence](evidence/frontend-qa/smoke/10-features-calendar.png) | See the #69 row for Windows delivery. Scheduled SMTP delivery was outside this frontend run. |
| US-09 · Browser notifications · #69 | Notify on the chosen day, suppress a repeat after reload, and explain blocked browser permission. | [Previous Chrome QA](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7465431408) · [Visible Chrome event log](evidence/frontend-qa/issue-69-visible-chrome.json) · [Follow-up report](TEST_REPORT.md#issue-69-takip-testi--windows-tarayıcı-bildirimi--2026-12-07) | **Automated, headless Chrome:** payment and trial-expiry Notification API calls passed, with no duplicate after reload. **Instrumented, visible Chrome:** a fresh payment emitted `show` with no console or notification errors. The blocked checkbox and explanation were verified. Trial expiry was unverified in this run. | **Manual Windows visibility: Fail.** With site permission granted, no banner or Notification Center entry was observed. Root cause undetermined. [Published QA comment](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7475572267) |
| US-09 · Notification preferences · #95 | Save preferences, load the current account's settings and recover from a load error. #95 requires the busy state to clear while Save stays disabled on failure. | [notifications.test.tsx](../../src/frontend/src/components/notifications.test.tsx) · FE-NOT-02/03. [auth.test.tsx](../../src/frontend/src/components/auth.test.tsx) · account-specific preferences. [PR #98](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/98) · post-fix accessibility regression. | **Pass · mock API** for saving, account-specific settings and reopen recovery. **Pass · real API** for saving and accepting the test-email request. **Pass · intercepted request on develop** for the visible error, cleared busy state, disabled Save and successful reopen. [Post-fix JSON](evidence/frontend-qa/BUG-NOT-01-post-fix/browser-results.json) | The [pre-fix failure](BUG-NOT-01.md) remains historical evidence. SMTP and screen-reader announcements were outside the follow-up. |
| US-10 · #75 | Show an ordered twelve-month forecast, identify the period and next-payment rule, and refresh after a subscription change. | [features.test.tsx](../../src/frontend/src/components/features.test.tsx) · FE-FOR-01/02 for ordered values and refresh, FE-FOR-03 for the EN/TR period and explanation. | **Pass · mock API.** Existing ordered values and price-change refresh were preserved. **Pass · Chrome + real API.** EN/TR period, explanation and all chart/table month labels matched the same 12 API months. [Mock JSON](evidence/frontend-qa/FE-FOR-03/mock-results.json) · [Chrome evidence](evidence/frontend-qa/FE-FOR-03/) | The follow-up verifies presentation and the period, with prior calculation evidence retained. |
| US-11 | Save a monthly budget, show warnings, refresh after subscription changes and allow recovery from failed writes. | [BudgetDialog.test.tsx](../../src/frontend/src/components/BudgetDialog.test.tsx) · `FE-BUD-01 (US-11): saves a comma-decimal monthly budget in EUR`, FE-BUD-02–06. [features.test.tsx](../../src/frontend/src/components/features.test.tsx) · `FE-BUD-07 (US-11): updates the dashboard budget after adding, editing and deleting a subscription`; `FE-LANG-01: localizes the dynamic $status budget message`. | **Pass · mock API/callbacks.** Validation, focus, cancellation, API and network recovery, pending-write protection, localized warnings and normal → warning → exceeded → normal transitions. **Pass · real API** for warning and exceeded examples. | Cross-currency budget boundary calculations are outside the recorded browser scenarios. |
| US-11 · Issue #79 | With a 1,000 TRY limit, verify 79% as OK, 80% and 100% as WARNING, and 101% as EXCEEDED. Verify the corresponding meter colors. | [features.test.tsx](../../src/frontend/src/components/features.test.tsx) · `FE-BUD-08 (US-11): renders $spent TRY at $percent% as $status`. [Chrome and real API evidence](evidence/frontend-qa/FE-BUD-08/results.json) · [Screenshots and results](TEST_REPORT.md#issue-79-follow-up--fe-bud-08-us-11). | **Pass · mock API, 4/4.** Class, balances, alert, percentage and fill width. **Pass · real API and Chrome, 4/4.** API status and amounts, visible alert behavior, and green → orange → orange → red computed CSS. | Evidence covers the horizontal meter. Circular indicator pending. At 101%, the meter's `aria-valuenow` exceeds `aria-valuemax`; see the report. |
| US-11 · #79 / #104 · PR #106 | Keep ring and bar colors aligned at 79/80/100/101% and cap numeric ARIA at 100 while keeping the real percentage visible. | FE-BUD-09, upstream boundary tests and [Chrome verification](evidence/frontend-qa/PR106-budget/browser-results.json). | **Pass · mock API and Chrome.** 8/8 EN/TR Chrome boundaries passed. At 101%, `aria-valuenow=100`, `aria-valuetext=101%` and both ring text and warning retained 101%. | The preceding FE-BUD-08 row records pre-fix behavior. |
| US-12 | Simulate one or more exclusions and show savings while preserving actual subscriptions. | [features.test.tsx](../../src/frontend/src/components/features.test.tsx) · `asks the API with the switched-off subscriptions and shows the saving`; `FE-SIM-01 (US-12): sends multiple exclusions and leaves subscriptions unchanged`. | **Pass · mock API.** Two exclusion IDs in the simulation request, expected savings displayed, active records retained and no subscription writes. **Pass · real API** for selected monthly saving and unchanged dashboard total. [Screenshot](evidence/frontend-qa/smoke/11-features-simulator.png) | Broader server-side calculation and persistence checks are outside this frontend report. |
| US-13 | Explain rule-based suggestions and show an empty state while preserving subscriptions. | [features.test.tsx](../../src/frontend/src/components/features.test.tsx) · `FE-SAV-01: displays savings suggestions without modifying subscriptions and translates them`; `FE-SAV-01 (US-13): displays an empty state when the API returns no suggestions`. | **Pass · mock API.** Suggestions and empty state render, with no subscription write. **Pass · real API** for same-category and budget-exceeded suggestions in the smoke data. | Full server rule boundary coverage is outside this frontend evidence. |
| US-14 · #80 | Search and select a service with a readable badge, prefill name/category/currency/cycle, enter price/date manually and save explicitly. | [features.test.tsx](../../src/frontend/src/components/features.test.tsx) · FE-CATADD-01 for overrides and FE-CATADD-02 for search, blank manual fields and Save. | **Pass · mock API.** Search, pre-Save protection and exact explicit POST. **Pass · Chrome + real API.** Search, two computed badge contrasts, four preset fields, blank price/date, zero POSTs on selection and HTTP 201 on Save. [Mock JSON](evidence/frontend-qa/FE-CATADD-02/mock-results.json) · [Chrome evidence](evidence/frontend-qa/FE-CATADD-02/) | The browser evidence samples Netflix and Microsoft 365. Existing catalog unit tests cover contrast for all services. |
| S3-AUTH-01 · S3-DB-02 | Register and sign in, protect account views and discard a late response from a previous session. | [auth.test.tsx](../../src/frontend/src/components/auth.test.tsx) · `creates an account`; `FE-AUTH-01 (S3-AUTH-01): restores a stored session and shows only B's subscription after switching accounts`; `FE-AUTH-02: ignores a late subscription response from the signed-out account`. | **Pass · mock API.** B's row remains after A's delayed response. **Pass · real API** for sign-up, sign-in and wrong-password scenarios. | Two-account backend isolation is outside the mock tests. |
| S3-AUTH-01 · S3-DB-02 · #103 | Registration conflicts follow the OpenAPI `409 EMAIL_TAKEN` contract. The registration screen stays signed out, and the first account retains access to its data. | [auth.test.tsx](../../src/frontend/src/components/auth.test.tsx) · FE-AUTH-03. [Chrome runner](../../src/frontend/e2e/targeted_regressions.py). | **Pass · mock API** for EN and TR. **Pass · real API** for same address, case and whitespace variants, plus original login, stable account ID and retained subscription. [Mock JSON](evidence/frontend-qa/FE-AUTH-03/mock-results.json) · [Browser JSON](evidence/frontend-qa/FE-AUTH-03/browser-results.json) | Local develop and synthetic accounts. The v0.6 SRS maps registration and account ownership. The exact conflict code and status come from OpenAPI. |
| S3-DB-01 | Preserve data after an application restart. | [smoke_test.py](../../src/frontend/e2e/smoke_test.py) ran against temporary SQLite. | **Not run as a restart test.** Persistence was used during browser smoke. | Database restart and migration verification belongs to backend/DevOps evidence. |
| REG-53 · #53 | Preserve entered data while switching language in the open modal. | [dialogs.test.tsx](../../src/frontend/src/components/dialogs.test.tsx) · `keeps name and price when TR is chosen inside the open form`; `translates validation messages that are already shown`. | **Pass · mock API and supplemental real API.** Name, amount, currency and date survived the switch in Chrome. [Screenshot](evidence/frontend-qa/REG-53-form-tr.png) | The named fields and exercised translation are the check scope. |
| REG-54 · #54 | Keep Tab and Shift+Tab focus inside a modal. | [dialogs.test.tsx](../../src/frontend/src/components/dialogs.test.tsx) · `moves Tab from the last control (Save) to the first, and Shift+Tab back`. Real Chrome supplemental keyboard check. | **Pass · mock API and real API.** Both directions wrapped, with 20/20 observations inside in each direction. [Tab](evidence/frontend-qa/REG-54-tab.png) · [Shift+Tab](evidence/frontend-qa/REG-54-shift-tab.png) | Assistive technology behavior was not assessed. |
| REG-55 · #55 | Return focus to the opening control on Escape. | [dialogs.test.tsx](../../src/frontend/src/components/dialogs.test.tsx) · `Escape closes the form and focuses 'Add subscription' again`. [smoke_test.py](../../src/frontend/e2e/smoke_test.py) · `#55 focus is back on Add subscription`. | **Pass · mock API and real API.** Dialog closed and focus returned to the actual trigger in Chrome. [Screenshot](evidence/frontend-qa/REG-55-focus-restored.png) | Scope includes the exercised add and delete dialogs. |

[Real API smoke log](evidence/frontend-qa/smoke.log) · [Supplemental browser results](evidence/frontend-qa/regression-results.json)

## PR #109 bağımsız regresyon matrisi · 6–7 Aralık 2026

Aday `9fb208f` üzerinde 192/192 frontend testi ve %97,40 satır kapsamı. Bu bölüm önceki tarihsel satırların üzerine yazmaz. [Test raporu](TEST_REPORT.md#pr-109-bağımsız-frontend-qa--67-aralık-2026)

| Gereksinim / issue | Test ve kanıt | Durum |
|---|---|---|
| #108 tema, cam, hareket | Tema/cam kalıcılığı, azaltılmış saydamlık, azaltılmış hareket. [Chrome](evidence/frontend-qa/PR109/chrome/results.json) | Pass |
| #108 gezinme, palet, detay | Klavye, giriş odağı, 1366/768/390 px gezinme ve gerçek ödeme verisi. [Erişilebilir adlar](evidence/frontend-qa/PR109/chrome/navigation-accessible-names.json) | Pass işlev. Fail masaüstünde çift erişilebilir ad. |
| #108 hızlı başlangıç, özet, iskelet, arama, indirmeler, tur, geri alma | Gerçek API, PNG/CSV, yükleme durumu, 7 saniye, aylık/yıllık ve kategori grafiği. [Chrome](evidence/frontend-qa/PR109/chrome/results.json) | Pass |
| #108 WCAG A/AA ve kontrast | 20 axe taraması, kategori ve form için 28 piksel ölçümü. [Axe](evidence/frontend-qa/PR109/chrome/axe.json) · [Kontrast](evidence/frontend-qa/PR109/contrast/contrast.json) | Pass otomatik axe ve form örnekleri. Fail iki açık/cam kategori metni. |
| #108 Figma | Canlı dosya erişimi. | Blocked |
| US-04 · #4 ve #53–55 | EN/TR, üç genişlik, %200 zoom, odak ve veri korunumu. [Yerleşim](evidence/frontend-qa/PR109/ui-regression/US-04-layout/browser-results.json) · [Chrome](evidence/frontend-qa/PR109/chrome/results.json) | Pass |
| US-07/11 · #66, #79, #104 | Gruplama, eşikler ve ARIA. [Gerçek API](evidence/frontend-qa/PR109/pr106-confirmed/) | Pass |
| US-08/10/12/13 · #67, #75, #81, #82, #83 | FE-SIM-01/02, 12 ay tahmin, dashboard, deneme ve öneriler. [Smoke](evidence/frontend-qa/PR109/chrome/smoke.log) | Pass |
| US-08 · #102 | EN/TR gerçek iptalde gelecekteki ücret mesajı eksik. [Chrome](evidence/frontend-qa/PR109/pr106-confirmed/PR106-trial/browser-results.json) | Fail. Detaydan güncel düzeltme testi Not Run. |
| US-14 · #80 | Normal katalog, hızlı başlangıç ve kısmi hata sonrası tekrar deneme. [Katalog kanıtı](evidence/frontend-qa/PR109/ui-regression/FE-CATADD-02/browser-results.json) | Pass |
| #103 | Tekrarlanan e-posta kaydı. [Chrome](evidence/frontend-qa/PR109/targeted-regression/FE-AUTH-03/browser-results.json) | Pass |
| US-09 · #68, #69, #95 | Takvim, ayarlar, hata toparlanması ve gerçek Chrome Notification çağrısı. [Native API](evidence/frontend-qa/PR109/notifications/notification-native-api.json) · [Ayarlar](evidence/frontend-qa/PR109/targeted-regression/BUG-NOT-01-post-fix/browser-results.json) | Pass. Görünür OS bildirimi Not Run. |

### GitHub kaydı ve kanıtların yeniden üretimi · 7 Aralık 2026

Geçici QA klasörü artık erişilebilir olmadığı için bu paketteki ekran görüntüleri ve JSON kanıtları aynı uygulama adayı `9fb208f` üzerinde yeniden üretildi. Yeniden çalıştırmada 192/192 test, 57/57 smoke, %97,40 satır ve %91,17 dal kapsamı kaydedildi. İlk çalıştırmanın ölçümleri yukarıda yer alıyor. Figma **Blocked**. Dosyalar QA teslim ağacından uygulanacak göreli yollarla saklanıyor.

[#110 masaüstü gezinme](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/110) · [#111 kontrast](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/111) · [#109 değerlendirmesi](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/109#issuecomment-7465520557) · [#102 iptal](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/102#issuecomment-7465431132) · [#69 tarayıcı bildirimi](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7465431408)

## PR #109 post-merge frontend retest · 2026-12-07

| Requirement | Current result on `a464e3a` | Evidence |
|---|---|---|
| US-08 / US-12 · #102 | **Fail overall.** List cancellation and Undo passed in EN/TR, including the original EUR amount and paid control. The detail panel's Edit flow persisted CANCELLED in both locales and showed only a generic update message without Undo. Simulator savings and trial-only messaging passed. | [Browser results](evidence/frontend-qa/PR109-retest/browser-results.json) · [#102](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/102) |
| Navigation · #110 | **Pass.** Chrome exposed one accessible name per navigation button in EN/TR at 1366, 768 and 390 px. Keyboard focus, activation and current-page indication passed. | [Browser results](evidence/frontend-qa/PR109-retest/browser-results.json) · [#110](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/110) |
| Category labels · #111 | **Pass.** Light glass Cloud & storage 6.0846:1 and News & reading 5.7407:1. All 36 expanded samples passed. Axe reported zero automated violations across 20 scans and left contrast checks incomplete. | [Browser results](evidence/frontend-qa/PR109-retest/browser-results.json) · [Axe](evidence/frontend-qa/PR109-retest/axe/axe.json) · [#111](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/111) |
| Live Figma comparison | **Blocked.** Live access and hotspot behavior could not be verified. | [Figma file](https://www.figma.com/design/Oc6ndiEg7g6wfcoTY17YiO/Subscription-Tracking-System---Sprint-2-Prototype?node-id=0-1) |

[Post-merge report](TEST_REPORT.md#pr-109-sonrası-bağımsız-frontend-retest--7-aralık-2026) · [PR #109](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/109)

## PR #114 frontend retest · 2026-12-07

| Requirement | Result | Evidence |
|---|---|---|
| US-08 / US-12 · #102 · detail edit and list cancellation | **Pass on PR #114 head `477ef13`.** In EN/TR, cancelling an uncharged trial through Detail → Edit or the list persisted CANCELLED and displayed the next charge in the original EUR currency. Undo was outside the status region and restored ACTIVE. On the edit route, the name change remained saved. Paid controls and simulator savings passed. The earlier edit-route Fail belongs to `a464e3a`. | [Browser JSON](evidence/frontend-qa/PR114-retest/browser-results.json) · [Suite validation](evidence/frontend-qa/PR114-retest/validation.json) · [PR #114](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/114) |

## Final merged develop verification · 2026-12-07

| Requirement | Final result on `e4a55ad` | Evidence |
|---|---|---|
| US-08 / US-12 · #102 | **Pass.** EN/TR list and Detail → Edit cancellation persisted CANCELLED. The trial message showed the next payment in EUR. Undo restored ACTIVE and preserved the name edit. Paid and simulator controls passed. | [Browser results](evidence/frontend-qa/DEVELOP-e4a55ad/browser-results.json) · [PR #114](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/114) |
| Navigation · #110 | **Pass.** Every navigation button had one accessible name in Chrome at 1366, 768 and 390 px in EN/TR. Keyboard focus and activation passed. | [Browser results](evidence/frontend-qa/DEVELOP-e4a55ad/browser-results.json) |
| Category labels · #111 | **Pass.** Light glass measured 6.0846:1 for Cloud & storage and 5.7407:1 for News & reading. All 36 expanded samples met 4.5:1. Axe recorded no automated violations across 20 scans and left contrast checks incomplete. | [Browser results](evidence/frontend-qa/DEVELOP-e4a55ad/browser-results.json) · [Axe JSON](evidence/frontend-qa/DEVELOP-e4a55ad/axe/axe.json) |
| #69 manual Windows visibility / live Figma | Existing **Fail / Blocked** records retained. | [#69 manual result](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7475572267) |

**Regression:** 47 previous QA cases retained, Vitest **198/198**, Chrome smoke **57/57**. [Merged develop commit](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/e4a55ad97816d7590d1efb8ef158e899c6b26edf) · [Validation JSON](evidence/frontend-qa/DEVELOP-e4a55ad/validation.json)

## Develop and PR #129 review · 2026-12-10

| Requirement or check | Status | Evidence |
|---|---|---|
| #128 · Browser smoke | **Develop CI 56/57, PR #129 CI Pass.** Installed Chrome smoke passed 57/57 on each build. A targeted resize during navigation yielded one page error in 24 attempts on `8e6a50d` and zero in 24 on `2ad28f1`. Merged develop verification is pending. | [Develop CI](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47918723829) · [PR CI](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47933777540) · [Local comparison](TEST_REPORT.md#128--ci-hatası-ve-yerel-karşılaştırma) |
| Navigation shortcuts · Last destination | **P2 confirmed on both builds.** After two near-simultaneous trusted Chrome key-down events for Subscriptions and Calendar, Calendar briefly appears and Subscriptions replaces it. Reproduced 16/16 per build across EN/TR desktop and mobile emulation with keyboard input. | [Input and view evidence](evidence/frontend-qa/2026-12-10/8e6a50d/navigation-keyboard-proof/targeted-results.json) · [Draft](evidence/frontend-qa/2026-12-10/github-rapid-navigation-draft.md) |
| #120 · Subscription row menu keyboard navigation | **P2 confirmed on both builds.** Tab and Shift+Tab return to the subscription link. Reproduced 8/8 per build across EN/TR desktop and mobile emulation with keyboard input. | [Focus evidence](evidence/frontend-qa/2026-12-10/8e6a50d/targeted-results.json) · [Draft for #120](evidence/frontend-qa/2026-12-10/github-120-keyboard-focus-draft.md) |
| Proposed Lighthouse accessibility regression target ≥95 | **Published accessibility samples scored 100.** The proposed target also covers the subscription list and form states in each locale. Published mobile performance scores are 90 for Dashboard and 77 for sign-in. | [Quality measures](../sprint-2/quality-measures.md) · [Lighthouse results](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/8e6a50d/docs/sprint-3/evidence/lighthouse/README.md) |

## Stacked frontend verification · 2026-12-10

Candidate `186f7e13` tree on develop `3c90f68`. PR #129 is merged. PRs #131, #135 and #136 are open and tested as a stack. [Stack and test environment](TEST_REPORT.md#birleşik-frontend-düzeltmeleri--10-aralık-2026)

| Check | Result | Evidence |
|---|---|---|
| #128 · Page transitions and viewport resize | **Pass.** Installed Chrome reported 0/24 errors on the combined candidate. Post-merge develop E2E CI passed. | [Chrome results](evidence/frontend-qa/stack-186f7e1/baseline/targeted-results.json) · [Develop CI](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/48530196516) |
| #130 / PR #131 · Subscription CSV and Excel export | **Pass.** Five EN/TR app, browser locale and timezone combinations passed CSV and XLSX structure checks. Excel Desktop opened five XLSX and three semicolon CSV exports with all eight columns. Automatic open in comma-configured Excel **Not Run**. | [Download results](evidence/frontend-qa/stack-186f7e1/exports/export-currency-results.json) · [Excel Desktop validation](evidence/frontend-qa/stack-186f7e1/exports/excel-desktop-retry.json) |
| US-06 / #134 / PR #135 · Original subscription price and base totals | **Pass.** EN/TR status appeared and expired. The note persisted across reload. TRY 1,964.76 converted to USD 39.30 on the Dashboard. Original amounts and currencies stayed identical in the list and API. | [Currency results](evidence/frontend-qa/stack-186f7e1/exports/export-currency-results.json) |
| #132 / PR #136 · Last navigation destination | **Pass.** The final selection stayed on Calendar in all 16 near-simultaneous and all 80 separately awaited keyboard trials. | [Near-simultaneous inputs](evidence/frontend-qa/stack-186f7e1/keyboard/targeted-results.json) · [Separate inputs](evidence/frontend-qa/stack-186f7e1/baseline/targeted-results.json) |
| #120 / PR #136 · Row menu keyboard exit | **Pass.** Eight EN/TR desktop and mobile checks moved to the expected control with one Tab or Shift+Tab. | [Chrome focus results](evidence/frontend-qa/stack-186f7e1/baseline/targeted-results.json) |
| Frontend regression | **Pass.** Vitest and coverage 229/229, production build successful, smoke 57/57. | [Test](evidence/frontend-qa/stack-186f7e1/test.log) · [Coverage](evidence/frontend-qa/stack-186f7e1/test-coverage.log) · [Build](evidence/frontend-qa/stack-186f7e1/build.log) · [Smoke](evidence/frontend-qa/stack-186f7e1/smoke.log) |
| #69 manual Windows visibility / live Figma | **Not Run** in the stacked retest. Historical **Fail / Blocked** remain recorded. | [Previous validation](TEST_REPORT.md#sprint-3-nihai-frontend-qa--birleşik-develop--7-aralık-2026) · [#69 manual evidence](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7475572267) |

## PR #135 · Currency switch during status Undo

| Check | Develop `10d32a3` | PR #135 `1e15a06` | Evidence |
|---|---|---|---|
| US-06 / #134 · Preserve the active status Undo window during a base-currency change | **Pass 4/4.** EN/TR cancel and pause with TRY → USD. At approximately 5.5 seconds, the Undo PATCH returned HTTP 200 and the API confirmed ACTIVE. | **Fail 4/4.** Undo disappeared 114.1–258.5 ms after appearing. Final API status stayed CANCELLED or PAUSED. | [Develop timing and API](evidence/frontend-qa/pr135-undo/10d32a3/results.json) · [PR timing and API](evidence/frontend-qa/pr135-undo/1e15a06/results.json) · [Request Changes draft](evidence/frontend-qa/pr135-undo/github-135-request-changes-draft.md) |
| Status Undo control without currency switch | **Pass 4/4.** | **Pass 4/4.** EN/TR cancel and pause, Undo remained usable at approximately 5.5 seconds and restored ACTIVE. | [Targeted retest](TEST_REPORT.md#pr-135--para-birimi-değişikliğinde-undo--hedefli-chrome-retest) |


## 2026-12-13 · #146 / #147 frontend regression

| Requirement | develop fe3e0c6 | #147 1a42902 | Evidence |
|---|---|---|---|
| Missing account, EN/TR | Fail, PATCH 404 and session retained | Pass, 401, localized sign-in, no stale UI or session after refresh | [Develop EN](evidence/frontend-qa/2026-12-13/qa146-147/dev-en.txt) · [TR](evidence/frontend-qa/2026-12-13/qa146-147/dev-tr.txt) · [PR EN](evidence/frontend-qa/2026-12-13/qa146-147/pr-en.txt) · [TR](evidence/frontend-qa/2026-12-13/qa146-147/pr-tr.txt) |
| Login, refresh, logout, re-login and subscription CRUD | Pass | Pass, paused row retained through refresh, active totals and calendar restored on Resume | [Develop](evidence/frontend-qa/2026-12-13/qa146-147/dev-valid.txt) · [PR](evidence/frontend-qa/2026-12-13/qa146-147/pr-valid.txt) |
| #84 automation and build | Pass | Pass, Vitest 239/239, lines 97.64%, smoke 57/57 | [Develop](evidence/frontend-qa/2026-12-13/qa146-147/dev-smoke.txt) · [PR](evidence/frontend-qa/2026-12-13/qa146-147/pr-smoke.txt) |
| #146 Render persistence and cause of reported loss | Unverified | Unverified | Mona to verify deployment. Backend review remains with Baran. |

[QA evidence](evidence/frontend-qa/2026-12-13/qa146-147/README.md) · [147](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/147#issuecomment-7670464277) · [146](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/146#issuecomment-7670464639) · [133](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/133#issuecomment-7670465041)


## 2026-12-13 · #69 reminder acceptance

| Check | Build | Result |
|---|---|---|
| One-day payment reminder while app open | fe3e0c6 | PASS. One Notification call, one construction, one show, zero errors. |
| Transient Windows banner | fe3e0c6 | Manual PASS. Delivery preceded explicit readiness. The observer later confirmed visibility. |
| Notification Center and same-day dedup | bf79d20 | Prior PASS, zero additional calls in five seconds after reload. No rerun. Earlier failure retained. |
| Email integration | Team evidence | Mona signed off. Ready for closure review by Meriç. |

[Events](evidence/frontend-qa/2026-12-13/banner69/events.jsonl) · [Manual observation](evidence/frontend-qa/2026-12-13/banner69/observation.md) · [QA #69](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7670834586) · [DevOps](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7660917883) · [Notification Center / dedup](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7659083672) · [Prior FAIL](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7475572267)


## 2026-12-13 · fe3e0c6 · US-08, US-09 and US-10

| Requirement | Result | Evidence |
|---|---|---|
| US-08 / #67 trial dates and payment scheduling | PASS against v0.6. The A31 row does not meet the later v0.7 First charge rule. | [Before](evidence/frontend-qa/2026-12-13/boundaries/A24.json) · [Equal](evidence/frontend-qa/2026-12-13/boundaries/A25.json) · [After](evidence/frontend-qa/2026-12-13/boundaries/A31.json) |
| US-10 / #75 twelve-month forecast | PASS. 30 Nov included, 1 Dec excluded. | [12 and 14 months](evidence/frontend-qa/2026-12-13/boundaries/B.json) |
| US-09 / #68 visible payments and navigation | Visible period PASS. Forward limit REQUIREMENT CLARIFICATION NEEDED. | [Last month](evidence/frontend-qa/2026-12-13/boundaries/B-en-cal-11.png) · [Back](evidence/frontend-qa/2026-12-13/boundaries/B-en-back.png) |

[Boundary evidence](evidence/frontend-qa/2026-12-13/boundaries/README.md) · [#67](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/67#issuecomment-7671244638) · [#75](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/75#issuecomment-7671244980) · [#68](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/68#issuecomment-7671245283) · [#102](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/102) · [#114 cancellation retest](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/114#issuecomment-7477027580)

[Revised SRS](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/a9b27e2/docs/sprint-3/SRS.md) · [#149](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/149) · [#150](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/150) — first-charge display and Android notification changes were not tested in this evidence set. Render persistence remains unverified.

## Sprint 4 independent frontend QA

**DRAFT — FINAL VERIFICATION PENDING** · 17 December 2026

These entries supplement the historical Sprint 3 runs. [Candidate report](../final/e2e-test-report.md) · [Full SHAs](../final/evidence/167/commits.txt) · [Separate unmerged PR drafts](../final/regression-drafts/README.md). Results apply to develop ee80a47 with the four frontend diffs.

| Requirement | Case ID | Verification | Candidate result | GitHub | Evidence |
|---|---|---|---|---|---|
| Authentication and language headers | S4-E01–05 | Session and invalid login | PASS · 5/5 | [#167](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167) | [smoke.csv](../final/evidence/167/smoke.csv) |
| US-03 and US-06 | S4-E06–09 | Totals and currency conversion | PASS · 4/4 | [#167](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167) | [smoke.csv](../final/evidence/167/smoke.csv) |
| US-01 and form accessibility | S4-E10–26 | Validation, localization and keyboard flow | PASS · 17/17 | [#167](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167) | [smoke.csv](../final/evidence/167/smoke.csv) |
| Subscription lifecycle | S4-E27–36 | Edit, status and deletion | PASS · 10/10 | [#167](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167) | [smoke.csv](../final/evidence/167/smoke.csv) |
| Dashboard and planning | S4-E37–52 | Trials, forecast, calendar, budget and simulator | PASS · 16/16 | [#167](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167) | [smoke.csv](../final/evidence/167/smoke.csv) |
| Reminders and mobile layout | S4-E53–57 | Settings, test mail, overflow and console | PASS · 5/5 | [#167](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167) | [smoke.csv](../final/evidence/167/smoke.csv) |
| Frontend regression | S4-U01 | Run full Vitest suite | PASS · 269/269 | [#163](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/163) | [vitest.txt](../final/evidence/167/vitest.txt) |
| Frontend coverage | S4-C01 | Minimum 50% per metric | PASS at floor · 89.10% to 97.53% | [#167](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167) | [coverage.json](../final/evidence/167/coverage.json) |
| Production build | S4-B01 | Type check and bundle | PASS · 85 modules | [#167](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167) | [build.txt](../final/evidence/167/build.txt) |
| US-09 · Delivery feedback | S4-R155 | Replace success after a late error and ignore older attempts | PASS · Latest result retained in EN/TR | [#155](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/155) | [browser.json](../final/evidence/167/browser.json) |
| US-09 · Permission feedback | S4-R156 | Offer retry after dismissal and distinguish denied | PASS · No submission on dismissal and retry succeeds | [#156](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/156) | [browser.json](../final/evidence/167/browser.json) |
| US-09 · Concurrent delivery | S4-R160 | Submit each reminder once per day | PASS with Web Locks · Three tabs made three calls for three items | [#160](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/160) | [browser.json](../final/evidence/167/browser.json) |
| US-09 · Recovery | S4-R154 | Retry failed items and suppress accepted items | PASS · Three rejections then three accepted retries and zero repeat calls | [#154](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/154) | [browser.json](../final/evidence/167/browser.json) |
| Trial billing | S4-R150 | Show first paid date in both languages | PASS · 25 January 2027 in EN/TR | [#150](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/150) | [browser.json](../final/evidence/167/browser.json) |
| WCAG 1.4.3 · Reminders | S4-R161 | Minimum contrast 4.5:1 | Pixel threshold met / axe INCOMPLETE · Minimum 4.768:1, 14 unresolved axe targets | [#161](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/161) | [accessibility.csv](../final/evidence/167/accessibility.csv) |
| WCAG 1.4.3 · Quick Start | S4-A182 | Saved text at least 4.5:1 | FAIL · 3.76:1 in light solid EN | [#182](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/182) | [axe.json](../final/evidence/167/axe.json) |
| Dialog semantics | S4-A183 | Valid ARIA role | FAIL · Invalid form role in 24 of 24 scans | [#183](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/183) | [accessibility.csv](../final/evidence/167/accessibility.csv) |
| US-09 · Physical Android | S4-M01 | Confirm visible notification on hardware | NOT VERIFIED · No hardware run | [#167](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167) | [README.md](../final/evidence/167/README.md) |

### Sprint 4 follow-up · six-PR local candidate

Earlier rows preserve the four-PR baseline. IDs below reference reruns of the same requirements. Release verification is pending.

| Requirement | Test ID | Latest observation | Issue / PR | Evidence |
|---|---|---|---|---|
| Frontend regression and production build | S4-U01, S4-B01 | 277/277 PASS, build PASS | #163, #167 | [Suites](../final/evidence/167/six-suites.txt) |
| Core journeys | S4-E01–57 | 57/57 PASS | #167 | [Smoke](../final/evidence/167/six-smoke.txt) |
| Coverage | S4-C01 | 97.53% statements and lines, 90.34% branches, 89.10% functions | #167 | [V8](../final/evidence/167/six-coverage.json) |
| Delivery, recovery and trial dates | S4-R155, S4-R156, S4-R160, S4-R154, S4-R150 | PASS in tested contexts | #155, #156, #160, #154, #150 | [Trace](../final/evidence/167/six-notifications.json) |
| Notification text | S4-R161 | 4.768:1 minimum, 14 axe incomplete | #161 / #176 | [Matrix](../final/evidence/167/six-matrix.csv) |
| Saved row and retry | S4-A182, S4-D182 | 7.684:1 minimum, retry PASS, four axe incomplete | #182 / #185 | [Samples](../final/evidence/167/six-incomplete.csv) |
| Dialog role and keyboard | S4-A183, S4-D183 | Both rules PASS in 24 views, settings persisted | #183 / #186 | [Dialogs](../final/evidence/167/six-dialogs.json) |
| Physical Android | S4-M01 | NOT VERIFIED | #167 | [Limitations](../final/e2e-test-report.md) |

## 18 December 2026 · Integrated develop 07e5d12

[Current evidence and full SHA](../final/evidence/167/07e5d12/README.md) supersede the historical candidates.

| Cases | Result | References |
|---|---|---|
| S4-E01–57, S4-C01 | 57/57, 277/277, build PASS, coverage 86.57–94.23% | #189 #178 #167 |
| D155, D156 | PASS EN/TR | #173 #174 |
| D160 | FAIL duplicate requests during account switch | #175 #160 #163 |
| D161, D182 | Pixel samples meet threshold, 152 matrix observations inconclusive | #176 #185 |
| D182, D183 | Retry and form persistence PASS | #185 #186 |
| S4-M01 | NOT VERIFIED | #167 |
| #187 | Independent PASS only on 15d86a2 | #188 |
| Windows Narrator | PARTIAL / NOT VERIFIED. Quick Start heading heard, dialog role unconfirmed. Remaining speech and focus checks outstanding. | [#167 follow-up](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167#issuecomment-7850491411) |
| Header reflow | 16/16 affected at 320 CSS px including native 400% zoom | [#193 evidence](../final/evidence/167/reflow-07e5d12/README.md) |
| Automated contrast follow-up | 134 new and 18 reused samples, minimum 4.6385:1. All 152 axe observations remain incomplete. | [Measurements](../final/evidence/167/contrast-samples-07e5d12.csv) |
| Final run | HOLD pending agreed SHA and remaining gates | [Commands and owners](../final/handover.md) · [Coverage](../final/frontend-coverage.md) |

## 19 December 2026 · Local #194 + #195 · 63dd7b7 · HOLD

| Requirement | Independent result | Evidence |
|---|---|---|
| S4-D160 · #160 / #163 | 7/10 duplicate failures on 07e5d12. Local pair passed 10 switches, 5 same-account controls, 3 instrumented switches and 2 native commit/retry probes. | [Requests and harness correction](../final/evidence/167/dec19/README.md) |
| #155 / #156 / #183 / #182 | EN/TR ordering, dismissal, persistence and selective retry passed. | [Functional log](../final/evidence/167/dec19/candidate-functional.txt) |
| #193 · WCAG 1.4.10 | 16/16 at 320 × 800 and native 400% (320 × 240), EN/TR × light/dark × solid/glass. Sign out reachable via Tab and Enter. | [Geometry and interactions](../final/evidence/167/dec19/reflow-results.json) |
| #167 · QA report | 286/286 Vitest, 59/59 smoke. Integrated rerun and manual gates outstanding. | [Report](../final/e2e-test-report.md) · [Coverage](../final/frontend-coverage.md) |

## 19 December · Full workflow on pre-integration develop 07e5d12 · HOLD

| Requirement | Outcome | Evidence |
|---|---|---|
| #160 / #163 | FAIL · 4/10 duplicate switch trials, 5/5 same-account passes | [Requests](../final/evidence/167/dec19-develop/account-switch.txt) |
| #155 / #156 / #182 / #183 | 8/8 EN/TR functional checks passed | [Log](../final/evidence/167/dec19-develop/functional.txt) |
| #161 / contrast | Reminders minimum 4.7684:1 across 24 success-text samples. All 182 samples met 4.5:1. Accessibility review remains open. | [Measurements](../final/evidence/167/dec19-develop/contrast.csv) |
| #193 / WCAG 1.4.10 | FAIL · 16/16 showed horizontal overflow in EN/TR across light/dark and solid/glass | [Geometry](../final/evidence/167/dec19-develop/reflow-results.json) |
| S4-M01 / physical Android | NOT VERIFIED · Render assets differ from both builds. | [Deployment comparison](../final/evidence/167/dec19-audit/README.md) |
| Manual screen reader | PARTIAL · Only the Quick Start heading confirmed. Independent retest or approved limitation required. | [PO disposition](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#issuecomment-7863247047) |
| #167 | 277/277 Vitest and 57/57 smoke on 07e5d12. CI-only #181 merged at 8e54689. Integrated retest required. | [Run and gates](../final/evidence/167/dec19-develop/README.md) |

## Integrated frontend QA · 20 December

Candidate `98093f347c820b0c231f297715200a120cc7fc19` supersedes earlier results for release review. [Run and issue mapping](../final/evidence/167/dec20/README.md).

| Regression | Integrated outcome |
|---|---|
| #167 S4-U01 / B01 / C01 / E2E | Builds PASS, 286/286 Vitest, 59/59 smoke, coverage minimum met. Merge and submission link pending. |
| #163 S4-D155 / D156 / D160 / R161 | EN/TR functional PASS, 10/10 switches, two transaction probes PASS and 24 success samples above threshold. Four defects closed. [163 owner confirmation](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/163#issuecomment-7888102367) · [PO confirmation](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/163#issuecomment-7888524344) · Aggregate #163 closed. |
| #182 / #183 | Retry, dialog validation and persistence PASS in EN/TR. 152 Category C observations across 48 views remain unverified as an accepted limitation. |
| #193 | 16/16 empty and 16/16 populated layouts PASS. [Furkan’s focus-order decision](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/193#issuecomment-7888081202) confirms logical order. #193 closed per [PO acceptance](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/193#issuecomment-7888523855). |
| S4-M01 / Physical Android OS banner | Local USB delivery and tap PASS on Redmi 13C. Staging OS banner NOT VERIFIED. |
| Password reset / #167 | Staging PASS per [Mona's manual test](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#issuecomment-7892540556) on 20 December. Brevo delivered the link, reset succeeded, the new password worked twice and the old password was rejected. Production remains NOT VERIFIED with the accepted Brevo SMTP limitation and Docker/Mailpit demo fallback. |
| Windows Narrator | PARTIAL / NOT VERIFIED. Accepted limitation. No WCAG or screen-reader conformance claim. |

[Release-owner decision](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#pullrequestreview-6431123011) · [Disclosure verification status](../final/e2e-test-report.md#accepted-limitations) · [152 mapped observations](../final/evidence/167/dec20-review/axe-disposition.csv)

[20 December staging checks and permission evidence](../final/evidence/167/staging-dec20/README.md) cover the authorized follow-up. [Physical Redmi LOCAL-USB](../final/evidence/167/redmi-local/README.md) and [SMTP capture](../final/evidence/167/dec20-local/README.md) cover local behavior only. Historical run statuses retain their original dates.
