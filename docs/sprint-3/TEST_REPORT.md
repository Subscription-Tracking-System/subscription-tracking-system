# Sprint 3 Frontend Test Report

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

## PR #133 · 12 Aralık 2026 · Frontend release doğrulaması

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

| Kapsam | Sonuç ve kanıt |
|---|---|
| [Vitest](evidence/frontend-qa/2026-12-12/pr133-bf79d20/frontend-test.log) ve [V8](evidence/frontend-qa/2026-12-12/pr133-bf79d20/frontend-coverage.log) | İki koşuda da 14/14 dosya, 239/239 test. [Coverage](evidence/frontend-qa/2026-12-12/pr133-bf79d20/coverage-summary.json) statements %97,64 · branches %90,42 · functions %88,97 · lines %97,64. |
| [Production build](evidence/frontend-qa/2026-12-12/pr133-bf79d20/frontend-build.log) ve [Chrome smoke](evidence/frontend-qa/2026-12-12/pr133-bf79d20/smoke/run.log) | TypeScript ve Vite başarılı. 57/57 kontrol geçti. |
| #139 · [32 temel](evidence/frontend-qa/2026-12-12/pr133-bf79d20/password-reset/results.json) ve [8 ek](evidence/frontend-qa/2026-12-12/pr133-bf79d20/password-reset-supplement/results.json) | 40/40 EN/TR masaüstü ve mobil. #140 bağlantı StrictMode 4/4 ve production 4/4. #141 aktif oturumda yeni bağlantı isteme 4/4. |
| [axe-core 4.11.1](evidence/frontend-qa/2026-12-12/pr133-bf79d20/a11y/axe/axe.json) | Önceki 20 taramanın tamamı, 0 otomatik ihlal. 20 taramanın her birinde bir adet eksik `color-contrast` sonucu var. |
| [#110 ve #111](evidence/frontend-qa/2026-12-12/pr133-bf79d20/a11y/browser-results.json) | 6/6 Chrome erişilebilir ad grubu doğru. 36/36 kategori kontrast örneği AA eşiğini geçti (en düşük 5,2576:1). Karşılaştırma seti 16/16. |
| [#137 Undo](evidence/frontend-qa/2026-12-12/pr133-bf79d20/undo/results.json) | İptal ve duraklatma sonrası para birimi değişimli/değişimsiz 8/8 geri yükleme, 8/8 doğal zaman aşımı. 5,5 sn’de Undo görünür, PATCH 200 ve durum ACTIVE. |
| [#132 hızlı gezinme](evidence/frontend-qa/2026-12-12/pr133-bf79d20/navigation/targeted-results.json) ve [klavye](evidence/frontend-qa/2026-12-12/pr133-bf79d20/rapid-keyboard/targeted-results.json) | 80/80 ayrı ve 16/16 yakın eşzamanlı girdide son hedef korundu. #120 satır menüsünde Tab ve Shift+Tab 8/8 doğru. |

## Önceki adaylara ait tarihsel kayıtlar

Aşağıdaki bölümler bf79d20 içindeki eski sonuçları ve o tarihteki açık işleri korur. Güncel değerlendirme üstte yer alır.

**Owner** · Pelin Yüksel (`pelinyuksel2016-gif`)

**Work items** · [#84 Frontend automated tests and coverage](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/84) · [#58 Shared unit test, coverage and regression task](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/58) · [#103 Duplicate registration](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/103) · [#95 Reminders dialog](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/95)

**Implementation commit** · `653a5cdfbd26045b11bec85e45a85551fc4c6dd5`

**Test revision** · Local `feature/sprint-3-frontend-qa` working tree on that commit, including the uncommitted frontend QA tests and coverage configuration

**Requirements baseline** · [Sprint 3 SRS v0.2 draft at `a10dbf6`](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/a10dbf6/docs/sprint-3/SRS.md)

**Son durum · 11 Aralık 2026** · `develop` `7506ffd`. #137 bağımsız Chrome retest **8/8 Pass**, smoke **57/57 Pass**. #139 `73290e8` için Chrome **32/40 Pass** ve doğrulanan iki bulgu nedeniyle *Request Changes* review'ı yayımlandı. [Bağımsız retest](#bağımsız-frontend-retest--11-aralık-2026)

## Bağımsız frontend retest · 11 Aralık 2026

`git fetch` sonrasında `develop` ucu `7506ffd12419bae8dba2f5dfb003b1182b0a103f` ve GitHub `refs/pull/139/head` ucu `73290e8fe278a1fcdeb1a111cbdd10b0d6919264` doğrulandı. İki ayrı temiz detached worktree, Node 22.22.0, Windows Chrome 158.0.8127.108, loopback API, ayrı geçici SQLite ve sentetik hesaplar kullanıldı. Mobil ölçümler 390 × 844 Chrome emülasyonunda, masaüstü 1366 × 768'de yapıldı. #139 için Vite development ve production derlemesi ayrı açıldı.

### Develop · `7506ffd`

| Kontrol | Sonuç |
|---|---|
| #137 · Undo | **8/8 Pass.** EN/TR × iptal/duraklatma × TRY → USD değişikliği/kontrol. Undo yaklaşık 5,5 saniyede kullanılabildi. Her geri alma PATCH'i HTTP 200 ve sonraki GET `ACTIVE`. Fiyat ve EUR para birimi aynı kaldı. |
| #137 · Doğal bitiş | **8/8 Pass.** Aynı matris Undo tıklanmadan tekrarlandı. Süre **7003,2–7009,8 ms**. Değişim kollarında ikinci denemede yaklaşık 2,5 saniyede USD → TRY seçildi. Sayaç baştan başlamadı. |
| Vitest ve derleme | **231/231**, 14 dosya. Frontend ve backend production derlemeleri başarılı. |
| Chrome smoke | **57/57 Pass**, üretim derlemesi. Test e-postası yerel log taşıyıcısıyla kabul edildi. |
| #132 · Hızlı gezinme | **16/16** yakın zamanlı güvenilir tuş çifti, **80/80** ardışık giriş. Son seçim Takvim olarak kaldı. [16 deneme](evidence/frontend-qa/2026-12-11/develop/rapid-keyboard/targeted-results.json) · [80 deneme](evidence/frontend-qa/2026-12-11/develop/navigation/targeted-results.json) |
| #120 · Satır menüsü odağı | **8/8 Pass.** EN/TR masaüstü ve mobil emülasyonda Tab ve Shift+Tab tek basışta kontrol sırasını izledi. [Odak kanıtı](evidence/frontend-qa/2026-12-11/develop/navigation/targeted-results.json) |
| #128 · View Transition ve yeniden boyutlandırma | **0/24** yakalanmamış sayfa hatası. [Chrome kaydı](evidence/frontend-qa/2026-12-11/develop/navigation/targeted-results.json) |
| #131 · CSV/XLSX | **5/5 CSV, 5/5 XLSX.** UTF-8 BOM, ayraç, sekiz sütun, özel karakterler, orijinal fiyatlar ve XLSX tarih hücreleri doğrulandı. Bu tur dosya indirme ve yapı doğrulaması yapıldı. [Dışa aktarma sonuçları](evidence/frontend-qa/2026-12-11/develop/exports/export-currency-results.json) |
| #135 · Para birimi bildirimi ve liste notu | **2/2 Pass**, EN/TR. Bildirim göründü ve kapandı. USD liste notu sayfa yenilendikten sonra da gösterildi. Toplam 1.964,76 TRY'den 39,30 USD'ye geçti. Abonelik satırları ve API verileri aynı kaldı. [Para birimi sonuçları](evidence/frontend-qa/2026-12-11/develop/exports/export-currency-results.json) |

| V8 kapsamı | Önceki aday `186f7e13` | Develop `7506ffd` | PR #139 `73290e8` |
|---|---:|---:|---:|
| Satır | %97,58 | **%97,58** (2914/2986) | **%97,64** (2983/3055) |
| İfade | %97,58 | **%97,58** (2914/2986) | **%97,64** (2983/3055) |
| Dal | %90,28 | **%90,30** (1500/1661) | **%90,42** (1539/1702) |
| Fonksiyon | %88,65 | **%88,65** (344/388) | **%88,94** (354/398) |

İlk paralel kapsam koşusunda `develop` 228/231, #139 236/237 geçti. Esbuild, sandbox içindeki tekrarın yapılandırmasını okuyamadı. Tek işçi ve 15 saniye vaka zaman aşımıyla yapılan son koşularda sırasıyla **231/231** ve **237/237** geçti. İlk girişimler ve son kapsam çıktı dosyaları saklandı. [Develop kapsamı](evidence/frontend-qa/2026-12-11/develop/coverage-summary.json) · [#139 kapsamı](evidence/frontend-qa/2026-12-11/pr139/coverage-summary.json) · [Ortam kaydı](evidence/frontend-qa/2026-12-11/environment.json)

**#84 QA dalı doğrulaması.** `7506ffd` tabanlı `feature/sprint-3-qa-final-update` dalında Vitest ve V8 kapsam koşuları **231/231**, production frontend build başarılı. Her iki Vitest koşusunda tek işçi ve vaka başına 15 saniyelik zaman aşımı kullanıldı. Kapsam değerleri üstteki `develop` koşusuyla aynı. Teslim edilen ekran görüntüleri senaryoları temsil eder. Tam yerel set yedeklendi. [Vitest](evidence/frontend-qa/2026-12-11/develop/qa-branch-verification/vitest.log) · [Kapsam logu](evidence/frontend-qa/2026-12-11/develop/qa-branch-verification/coverage.log) · [Kapsam JSON](evidence/frontend-qa/2026-12-11/develop/qa-branch-verification/coverage-summary.json) · [Build](evidence/frontend-qa/2026-12-11/develop/qa-branch-verification/build.log)

[Undo zaman çizelgesi ve API](evidence/frontend-qa/2026-12-11/develop/undo/results.json) · [Vitest](evidence/frontend-qa/2026-12-11/develop/frontend-test.log) · [Chrome smoke](evidence/frontend-qa/2026-12-11/develop/smoke/run.log) · [İngilizce #137 yorum taslağı](evidence/frontend-qa/2026-12-11/develop/github-137-retest-draft.md)

### PR #139 · `73290e8`

**Chrome toplamı 32/40 Pass, 8/40 Fail.** Her senaryo EN/TR × masaüstü/mobil olmak üzere dört kez çalıştırıldı. Frontend Vitest **237/237**, 14 dosya. Frontend ve backend production derlemeleri başarılı.

| Senaryo | Chrome sonucu |
|---|---|
| Geçerli sıfırlama bağlantısı · Vite development | **0/4 Pass.** StrictMode altında URL'deki token kaldırıldı ve giriş başlığı göründü. Yeni şifre alanları açılmadı. |
| Aynı geçerli bağlantı akışı · production | **4/4 Pass.** Sıfırlama formu açıldı, token URL'den kaldırıldı. |
| Geçerli bağlantı, doğrulama ve tekrar giriş | **4/4 Pass.** Kısa şifre ve uyuşmayan tekrar için yerelleştirilmiş hata. Sıfırlama HTTP 200; otomatik giriş, eski şifrenin HTTP 401 ile reddi ve yeni şifreyle giriş başarılı. Sıfırlama formunda taşma görülmedi, klavye odağı giriş ve eylemler arasında ilerledi. |
| Geçersiz, süresi dolmuş ve kullanılmış bağlantılar | Her biri **4/4 Pass**, toplam **12/12**. API HTTP 400 `INVALID_RESET_TOKEN`, yerelleştirilmiş hata ve oturum kapalıyken yeni bağlantı formuna geçiş. Süre dolumu, yalnızca sentetik tokenın SQLite son kullanım tarihi değiştirilerek sınandı. |
| E-posta giriş doğrulaması ve bilinmeyen adres | **4/4 Pass.** Yerelleştirilmiş geçersiz adres uyarısı, bilinmeyen adres için HTTP 202 ve genel onay. Yerel log taşıyıcısı bilinmeyen adrese e-posta üretmedi. Bilinen hesaplara ait TR/EN log mesajı ve 30 dakikalık süre metni doğrulandı. |
| Aktif oturum + “Yeni bağlantı iste” | **0/4 Pass** production. Geçersiz bağlantı uyarısındaki düğme e-posta formunu açmak yerine çalışma alanına döndü. |
| İstek formu klavye ve yerleşim | **4/4 Pass.** Başlık odağı, e-posta → gönder → geri sırası, görünür kontroller ve yatay taşma kontrolü. |
| Aktif oturum + geçerli bağlantı | **4/4 Pass.** 129 karakterlik şifre reddedildi, geçerli yeni şifre kabul edildi ve çalışma alanı açıldı. |

**Yayımlanan review: Request Changes.** Gönderim öncesi `git fetch` ve GitHub PR başı kontrolü `73290e8fe278a1fcdeb1a111cbdd10b0d6919264` ucunu doğruladı. Açık ve kapalı kayıt aramasında iki belirtiyi izleyen ayrı issue bulunmadı. #140 ve #141, Furkan'a (`ugurlufurkan`) atandı ve `bug`, `QA`, `Sprint 3` etiketleri uygulandı. Depoda P2 etiketi bulunmadığı için öncelik issue metinlerine yazıldı. Eski oturumun iptali ve eşzamanlı sıfırlama, Baran'ın bağımsız doğrulamasını bekleyen kod incelemesi bulguları. Gerçek SMTP teslimatı Mona'nın doğrulamasında.

| Yayımlanan QA kaydı | Bağlantı |
|---|---|
| #137 · 8/8 Undo ve 8/8 doğal bitiş, Chrome zamanlamaları ve API sonuçları | [İngilizce retest yorumu](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/137#issuecomment-7617808028) |
| #140 · P2, React StrictMode development formu | [GitHub issue](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/140) · [Development ekranı](evidence/frontend-qa/2026-12-11/pr139/password-reset/EN-desktop-development-strictmode.png) · [Production kontrolü](evidence/frontend-qa/2026-12-11/pr139/password-reset/EN-desktop-production-strictmode.png) |
| #141 · P2, açık oturumda yeni bağlantı isteği | [GitHub issue](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/141) · [Bağlantı hatası](evidence/frontend-qa/2026-12-11/pr139/password-reset/TR-mobile-production-signed-in-request-new-error.png) · [Düğme sonrası](evidence/frontend-qa/2026-12-11/pr139/password-reset/TR-mobile-production-signed-in-request-new.png) |
| #139 · Request Changes, `73290e8`, Chrome 32/40 ve Vitest 237/237 | [Resmî GitHub review](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/139#pullrequestreview-6297174069) |

[Ana Chrome matrisi](evidence/frontend-qa/2026-12-11/pr139/password-reset/results.json) · [Ek Chrome matrisi](evidence/frontend-qa/2026-12-11/pr139/password-reset-supplement/results.json) · [Vitest](evidence/frontend-qa/2026-12-11/pr139/frontend-test.log) · [StrictMode bug taslağı](evidence/frontend-qa/2026-12-11/pr139/bug-strictmode-reset-draft.md) · [Oturum açıkken yeni bağlantı bug taslağı](evidence/frontend-qa/2026-12-11/pr139/bug-signed-in-request-new-link-draft.md) · [Review taslağı](evidence/frontend-qa/2026-12-11/pr139/github-139-review-draft.md) · [Baran için backend QA notu](evidence/frontend-qa/2026-12-11/pr139/backend-qa-handoff-en.md)

#69 Windows bildirimi **Fail**, canlı Figma **Blocked** ve virgül ayarlı Excel'de otomatik CSV açılışı **Not Run** olarak kayıtlı. Bu üç manuel senaryo bu turda çalıştırılmadı.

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

## Frontend değişiklikleri ve PR incelemesi · 10 Aralık 2026

GitHub'da `develop` ucu `8e6a50d`, tek açık PR #129'un ucu `2ad28f1`. İlk inceleme, 7 Aralık QA sürümünden sonraki frontend ve CI değişikliklerini, PR #129'un kod farkını ve GitHub Actions sonuçlarını kapsadı. Ardından yerel Chrome testleri hedefli doğrulama bölümüne eklendi. Lighthouse değerleri yayımlanan ölçümden alındı. [Develop](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/8e6a50da36d5d52b96502f27c1c77d09fd02c770) · [PR #129](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/129)

| Kapsam | Sonuç |
|---|---|
| #117 ve #127 ile gelen UI değişiklikleri | İptal edilen aboneliğin erişim bitişi, animasyonlar, mobil detay paneli ve satır menüsü, ayarlar, kısayollar, yıl görünümü, kurulum, yazdırma ve örnek veri akışları eklendi. Uygulama ekibinin doğrulamaları UI refresh belgesinde kayıtlı. Satır menüsündeki klavye odağı bulgusu aşağıda. [UI refresh](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/8e6a50d/docs/sprint-3/ui-refresh.md) |
| Develop CI · `8e6a50d` | **E2E smoke Fail (56/57).** Tarayıcı, pencere boyutu değişirken iptal edilen sayfa geçişinden yakalanmamış hata bildirdi. App CI ve Contract CI başarılı. [#128](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/128) · [E2E smoke](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47918723829) · [App CI](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47918723612) · [Contract CI](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47918723541) |
| PR #129 CI · `2ad28f1` | **E2E smoke, App CI ve Contract CI Pass.** PR, mevcut `finished` işleyicisine `ready` ve `updateCallbackDone` hata işleyicilerini ekliyor. PR açıklamasında 222/222 frontend testi ve beş yerel 57/57 smoke koşusu bildiriliyor. #128'in develop kabulü için birleşme sonrasındaki smoke sonucu bekleniyor. [PR #129](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/129) · [E2E smoke](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47933777540) · [App CI](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47933777447) · [Contract CI](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47933777459) |
| Lighthouse | 7 Aralık tarihli tek ölçümde performans masaüstünde 100, mobil Dashboard'da 90 ve mobil girişte 77. Erişilebilirlik, en iyi uygulamalar ve SEO dört ölçümde de 100. Kalite belgesindeki 95/100 eşiği önerilen **erişilebilirlik regresyon** hedefi. Mobil performans puanları ölçüm bulgusu olarak kayıtlı. #127 iş akışı E2E smoke çalıştırıyor. [Kalite ölçütleri](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/8e6a50d/docs/sprint-2/quality-measures.md#L46) · [Lighthouse raporu](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/8e6a50d/docs/sprint-3/evidence/lighthouse/README.md) · [CI iş akışı](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/8e6a50d/.github/workflows/e2e-smoke.yml) |

### Kod inceleme bulguları

1. **P2 · Hızlı gezinmede önceki hedef son seçimin üzerine yazabilir.** `App.tsx` içindeki geçiş işleyicisi bekleyen animasyonu atlayıp yeni sayfaya geçiyor. Tarayıcı, animasyon atlandığında bekleyen DOM güncelleme callback'ini yine çalıştırıyor. Örneğin Dashboard'dan Abonelikler'e geçiş beklerken Takvim seçilirse, eski callback Abonelikler'i tekrar gösterebilir. PR #129'un testi callback'i eşzamanlı çağırdığı için bu sıralamayı kapsamıyor. Bulguyu geciktirilmiş callback ile sınayın ve son seçilen hedefi koruyun. Bu davranış `develop` tabanında da mevcut. [Geçiş işleyicisi](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/2ad28f17a1275fedcce77844c91b5efc038bb911/src/frontend/src/App.tsx#L82) · [PR testi](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/2ad28f17a1275fedcce77844c91b5efc038bb911/src/frontend/src/components/refresh.test.tsx#L792) · [ViewTransition davranışı](https://developer.mozilla.org/en-US/docs/Web/API/ViewTransition/skipTransition)
2. **P2 · Satır menüsü Tab sırasını kesiyor.** `RowMenu.tsx`, Tab ve Shift+Tab için varsayılan davranışı iptal edip odağı abonelik bağlantısına döndürüyor. Klavye kullanıcısı sonraki veya önceki kontrole gitmek için tuşa tekrar basmak zorunda kalıyor. Escape ile odağı satıra döndürme davranışı korunabilir. Tab ve Shift+Tab için menünün kapanmasını ve odağın ilgili yönde ilerlemesini doğrulayın. [Satır menüsü](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/8e6a50d/src/frontend/src/components/RowMenu.tsx) · [WAI-ARIA menü klavye davranışı](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/)

Önceki doğrulamadan taşınan manuel durumlar #69 Windows bildirimi için **Fail**, canlı Figma karşılaştırması için **Blocked**. Bu iki senaryo için yeni kanıt eklenmedi.

## Hedefli Chrome doğrulaması · 10 Aralık 2026

`git fetch --all --prune` sonrasında `develop` ucu `8e6a50d`, açık ve birleşmemiş #129 ucu `2ad28f1` olarak doğrulandı. İki ayrık, temiz worktree'de production frontend build alındı. Her koşu kurulu Windows Chrome 158.0.8127.108, loopback API, ayrı geçici SQLite ve sentetik hesap kullandı. API kaynakları iki commit'te aynı olduğu için aynı API derlemesi kullanıldı. Backend test paketi çalıştırılmadı. [Develop](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/8e6a50d) · [PR #129](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/129)

### #128 · CI hatası ve yerel karşılaştırma

CI'da başarısız olan 57. kontrol **`no unexpected console or page errors (the 409 and the wrong-password 401 are expected)`**. 390 px mobil adımdan sonra kontrol, `Transition was aborted because of invalid state. Viewport size changed` hatasını yakaladı. #129 mevcut `finished` işleyicisine `ready` ve `updateCallbackDone` için rejection işleyicileri ekliyor. `ready` animasyon atlandığında veya başlamadan iptal edildiğinde reddedilebilir. `updateCallbackDone` ise DOM güncelleme callback'i hata verdiğinde reddedilir. [#128](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/128) · [Develop CI adımı](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47918723829/job/146975612219#step:9:1) · [PR değişikliği](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/129/files) · [PR CI adımı](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47933777540/job/147028859037#step:9:1)

| Yerel koşu | Develop `8e6a50d` | PR #129 `2ad28f1` |
|---|---|---|
| Değiştirilmemiş E2E smoke | **57/57 Pass** | **57/57 Pass** |
| Gezinme sırasında viewport değişimi, dört dil ve ekran kombinasyonunda altışar deneme | **1/24 sayfa hatası.** EN masaüstünde `Transition was skipped. skipTransition() called`. | **0/24 sayfa hatası.** |

Yerel standart smoke koşusunda CI hatası tetiklenmedi. Hedefli boyut değiştirme koşusu aynı geçiş hatası sınıfını farklı bir Chrome mesajıyla tetikledi. #128'in kabulü, #129 birleşince `develop` CI koşusuyla doğrulanabilir. [Develop smoke](evidence/frontend-qa/2026-12-10/8e6a50d/smoke.log) · [PR smoke](evidence/frontend-qa/2026-12-10/2ad28f1/smoke.log) · [Develop Chrome JSON](evidence/frontend-qa/2026-12-10/8e6a50d/targeted-results.json) · [PR Chrome JSON](evidence/frontend-qa/2026-12-10/2ad28f1/targeted-results.json)

### Doğrulanan P2 · Satır menüsünden Tab ile çıkış

**Adımlar.** Abonelikler'de ilk abonelik bağlantısına klavyeyle odaklan. Shift+F10 ile satır menüsünü aç. Tab'a bir kez bas. Menü yeniden açıldığında Shift+Tab ile tekrarla.

**Beklenen.** Menü kapanırken odak ilgili yönde devam eder. Bu fikstürde Tab, Düzenle'ye, Shift+Tab CSV indirme düğmesine gider. **Gerçekleşen.** Her iki tuş menüyü kapatıp odağı abonelik bağlantısına döndürüyor. Bir sonraki veya önceki kontrole ilerlemek için aynı tuşa yeniden basmak gerekiyor. Her commit'te EN/TR × masaüstü 1366 × 768 ve dokunma emülasyonlu mobil 390 × 844 × iki tuş, **8/8** yeniden üretim. Mobil kontrolde Chrome'a klavye girdisi gönderildi.

GitHub taramasında aynı belirti için ayrı kayıt bulunmadı. Açık #120 satır menüsünün kabul maddesi ve odağın satıra dönüşünü birlikte tanımlıyor. Taslak, Tab yönünde ilerleme ile Escape sonrası odak iadesinin ayrımını bu kayıt üzerinde netleştiriyor. [#120](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/120) · [WAI-ARIA menü davranışı](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/) · [EN masaüstü gerçek odak](evidence/frontend-qa/2026-12-10/8e6a50d/en-US-desktop-Tab-actual.png) · [TR mobil gerçek odak](evidence/frontend-qa/2026-12-10/8e6a50d/tr-TR-mobile-Shift%2BTab-actual.png) · [İngilizce #120 takip taslağı](evidence/frontend-qa/2026-12-10/github-120-keyboard-focus-draft.md)

### Doğrulanan P2 · Son gezinme seçiminin üzerine yazılması

**Adımlar.** Animasyonlar açıkken, aboneliği bulunan hesapla Dashboard'u aç. `2` (Abonelikler) ve hemen ardından `3` (Takvim) klavye kısayoluna bas. Otomasyonda iki tuş basışı Chrome DevTools Protocol üzerinden arka arkaya gönderildi. Chrome iki girdiyi de güvenilir klavye olayı olarak kaydetti. Ölçülen girdi aralığı 0,3–1,4 ms. Mobilde dokunma emülasyonlu viewport ve klavye girdisi kullanıldı.

**Beklenen.** Takvim seçili kalır. **Gerçekleşen.** Takvim açıldıktan sonra Abonelikler geri geldi ve seçili kaldı. Her iki commit'te EN/TR × masaüstü 1366 × 768 ve mobil 390 × 844 × dörder deneme, **16/16** yeniden üretim. Ayrı ayrı beklenen klavye komutlarıyla yapılan 80'er denemede sorun görülmedi. Çok hızlı fare ve dokunma stres koşusunda ikinci tıklama Chrome'un olay kaydında yer almadığı için bu koşu, seçimin üzerine yazılmasına kanıt olarak kullanılmadı. Kod incelemesindeki bekleyen callback açıklaması gözlenen ekran sıralamasıyla uyumlu. [Develop olay dizisi](evidence/frontend-qa/2026-12-10/8e6a50d/navigation-keyboard-proof/targeted-results.json) · [PR olay dizisi](evidence/frontend-qa/2026-12-10/2ad28f1/navigation-keyboard-proof/targeted-results.json) · [EN masaüstü ekranı](evidence/frontend-qa/2026-12-10/8e6a50d/navigation-keyboard-proof/en-US-desktop-native-keyboard-navigation-actual.png) · [TR mobil ekranı](evidence/frontend-qa/2026-12-10/2ad28f1/navigation-keyboard-proof/tr-TR-mobile-native-keyboard-navigation-actual.png)

GitHub'da açık ve kapalı kayıtlar tarandı. #128 yakalanmamış geçiş hatasını, #110 gezinme düğmelerinin yinelenen erişilebilir adlarını kapsıyor. Son seçimin üzerine yazılması için eşleşen kayıt bulunmadı. [#128](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/128) · [#110](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/110) · [İngilizce gezinme issue taslağı](evidence/frontend-qa/2026-12-10/github-rapid-navigation-draft.md) · [İngilizce #128 takip taslağı](evidence/frontend-qa/2026-12-10/github-128-smoke-retest-draft.md)

## Birleşik frontend düzeltmeleri · 10 Aralık 2026

`git fetch --all --prune` sonrası `develop` ucu `3c90f68`. Bu commit #129'u içeriyor. #131, #135 ve #136 açık ve hedefleri `develop`. Furkan'ın sırası **#129 → #131 → #135 → #136**. #135, #131'in iki commit'ini ve #129 düzeltmesini içeriyor. #136, #135'in üzerine iki P2 düzeltmesini ekliyor. [Develop](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/3c90f68225946e0e3c20977828c97173848618fc) · [Birleşme sonrası E2E CI](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/48530196516)

| PR | Kaynak commit | Durum |
|---|---|---|
| [#129 · #128 geçiş hatası](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/129) | `2ad28f17` | `3c90f68` ile birleşti. Develop E2E, App ve Contract CI başarılı. |
| [#131 · #130 Excel ve CSV](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/131) | `eaa16c9` → `a011cc78` | Açık. Son commit CSV ayraçlarını uygulama dilinden tarayıcı dili ve saat dilimi ipuçlarına taşıyor. [PR açıklaması](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/131#issuecomment-7584470005) |
| [#135 · #134 para birimi notu](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/135) | `7ffbccd` → `1e15a06` | Açık. #131 üzerine kurulu, #129'u da içeriyor. |
| [#136 · #132 ve #120 P2 düzeltmeleri](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/136) | `186f7e13` | Açık. #129, #131 ve #135'i içeriyor. |

Temiz ve ayrık worktree'de `develop` ile sıralı PR zincirinin ucu `186f7e13`, `git merge --no-commit --no-ff` ile çatışmasız birleştirildi. Adayın ağaç kimliği `18453562391d4ad065aa21d75bd40b31dcf28831`, #136 ucunun ağacıyla aynı. Windows Chrome 158.0.8127.108, Node 22, üretim frontend derlemesi, loopback API, geçici SQLite ve sentetik hesaplar kullanıldı. API kaynakları aynı olduğu için mevcut API derlemesi kullanıldı.

| Değişiklik | Sonuç | Bağımsız doğrulama |
|---|---|---|
| #128 · Sayfa geçişi ve yeniden boyutlandırma | **Pass** | EN/TR × 1366 × 768 masaüstü ve 390 × 844 mobil emülasyon, altışar denemede **0/24** Chrome sayfa hatası. [Tarayıcı kaydı](evidence/frontend-qa/stack-186f7e1/baseline/targeted-results.json) |
| #131 · CSV indirme | **Pass** | Chrome'da **5/5** dil/bölge eşleşmesi. TR tarayıcı dili veya İstanbul saat diliminde `;` ve ondalık virgül, EN–UTC koşulunda `,` ve ondalık nokta. Başlıklar uygulama dilinde kaldı. UTF-8 BOM, Türkçe karakterler, tırnak ve ayraç içeren ad, sekiz sütun, üç abonelik, fiyatlar, USD/EUR/TRY, durum ve tarihler doğrulandı. [İndirme kayıtları](evidence/frontend-qa/stack-186f7e1/exports/export-currency-results.json) |
| #131 · XLSX dosya yapısı | **Pass** | **5/5**. ZIP bütünlüğü, yerel başlıklar, orijinal veriler, sayısal fiyatlar, gerçek tarih hücreleri, kalın ve sabit başlık satırı ve otomatik filtre doğrulandı. [OOXML doğrulaması](evidence/frontend-qa/stack-186f7e1/exports/export-currency-results.json) |
| #131 · Gerçek Microsoft Excel | **Pass** | Excel Desktop 16.0 build 20625, `;` ve ondalık virgül bölge ayarıyla **5/5 XLSX** ve bu ayarla eşleşen **3/3 CSV** dosyasını açtı. Hücre içeriği, sayısal fiyatlar ve XLSX tarihleri doğrulandı. Virgül ayraçlı iki CSV'nin dosya içeriği doğrulandı. Virgül ayarlı gerçek Excel ortamında otomatik açılış **Not Run**. İlk COM açma denemesi hata verdi, kısa geçici yol ve basit salt okunur Open çağrısıyla Excel'in ürettiği kontrol dosyası ve sekiz aday dosyası başarıyla açıldı. [Excel Desktop sonuçları](evidence/frontend-qa/stack-186f7e1/exports/excel-desktop-retry.json) |
| #135 · Para birimi notu | **Pass** | EN ve TR'de üst çubuktan TRY → USD seçildiğinde doğru geçici mesaj göründü ve kapandı. Abonelikler notu sayfa yeniden yüklendikten sonra da USD gösterdi. Dashboard aylık toplamı **1.964,76 TRY → 39,30 USD** oldu. Üç aboneliğin orijinal fiyatları ve USD/EUR/TRY para birimleri hem satırda hem API kaydında aynı kaldı. [EN mesaj](evidence/frontend-qa/stack-186f7e1/exports/EN-currency-toast.png) · [TR kalıcı not](evidence/frontend-qa/stack-186f7e1/exports/TR-currency-note.png) · [Veri doğrulaması](evidence/frontend-qa/stack-186f7e1/exports/export-currency-results.json) |
| #136 · #132 hızlı gezinme | **Pass** | Önceki EN/TR masaüstü ve mobil matrisiyle güvenilir yakın eşzamanlı Chrome klavye girdilerinde **16/16** ve ayrı girdilerde **80/80** son hedef Takvim olarak kaldı. [16 deneme](evidence/frontend-qa/stack-186f7e1/keyboard/targeted-results.json) · [80 deneme](evidence/frontend-qa/stack-186f7e1/baseline/targeted-results.json) |
| #136 · #120 satır menüsü odağı | **Pass** | Önceki matrisle **8/8**. Shift+F10 sonrası Tab tek basışta Düzenle'ye, Shift+Tab tek basışta CSV indirme düğmesine geçti. [Odak kayıtları](evidence/frontend-qa/stack-186f7e1/baseline/targeted-results.json) · [TR mobil Tab](evidence/frontend-qa/stack-186f7e1/baseline/tr-TR-mobile-Tab-actual.png) |
| Frontend test, kapsam, üretim derlemesi ve smoke | **Pass** | `npm test` ve `npm run test:coverage` **229/229, 14 dosya**. Kapsam **%97,58 ifade ve satır**, **%90,28 dal**, **%88,65 fonksiyon**. `npm run build` başarılı. Chrome smoke **57/57**. [Vitest](evidence/frontend-qa/stack-186f7e1/test.log) · [Kapsam](evidence/frontend-qa/stack-186f7e1/test-coverage.log) · [Build](evidence/frontend-qa/stack-186f7e1/build.log) · [Smoke](evidence/frontend-qa/stack-186f7e1/smoke.log) |

Önceki QA vakaları, yerel değişiklikler ve 10 Aralık kanıtları korundu. Eski QA dosyalarındaki sekiz satır menüsü ve hızlı gezinme matrisleri aynı tarayıcı betiğiyle tekrarlandı. #69 manuel Windows bildirimi **Fail**, canlı Figma **Blocked** olarak önceki kanıtta kalıyor. Bu iki manuel akış bu turda **Not Run**. [#69 manuel kanıt](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7475572267)

## PR #135 · Para birimi değişikliğinde Undo · Hedefli Chrome retest

**Regresyon doğrulandı.** `develop` `10d32a3` ve açık #135 adayı `1e15a06` ayrı temiz worktree'lerde üretim derlemesiyle karşılaştırıldı. Windows'ta kurulu Chrome 158.0.8127.108, 1366 × 768, sentetik aktif ve ücretli EUR aboneliği, loopback API ve her sürüm için ayrı geçici SQLite kullanıldı. İki sürüm aynı API kaynaklarına sahip. Kapsam, üst çubuktan TRY → USD değişikliğiyle yapılan hedefli Undo senaryoları. [Develop](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/10d32a3) · [#135](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/135)

| Senaryo | Develop `10d32a3` | PR #135 `1e15a06` | #135 Undo kaybı |
|---|---|---|---:|
| EN · İptal → USD | **Pass** | **Fail**, API `CANCELLED` kaldı | 258,5 ms |
| EN · Duraklat → USD | **Pass** | **Fail**, API `PAUSED` kaldı | 143,0 ms |
| TR · İptal → USD | **Pass** | **Fail**, API `CANCELLED` kaldı | 114,1 ms |
| TR · Duraklat → USD | **Pass** | **Fail**, API `PAUSED` kaldı | 141,0 ms |
| EN/TR · İptal ve duraklat, para birimi değişmeden | **Pass 4/4** | **Pass 4/4** | — |

**Beklenen.** Undo, para birimi değiştirilse de kendi yedi saniyelik süresi içinde kullanılabilir. **Gerçekleşen.** #135'te para birimi bildirimi mevcut mesajın ve Undo düğmesinin yerini aldı. Tablodaki süreler Undo'nun DOM'da görünmesinden kaybolmasına kadar ölçüldü. Düğme, para birimi değişim olayından **2,5–5,1 ms** sonra kaldırıldı. İlk durum PATCH'i HTTP 200 döndü. Dört başarısız senaryoda geri alma PATCH'i gönderilmedi ve son API GET'i yeni durumu korudu. Başarılı 12 senaryoda Undo yaklaşık **5,5 saniyede** görünür ve tıklanabilirdi. Undo PATCH'i HTTP 200 döndü ve API `ACTIVE` durumunu doğruladı. Aboneliğin 12,34 EUR tutarı her senaryoda korundu. [Undo süresi](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/1e15a065413d377ca8220ee9b48bf16bf7b8e156/docs/sprint-3/ui-refresh.md#L29) · [Develop zamanlama/API](evidence/frontend-qa/pr135-undo/10d32a3/results.json) · [PR zamanlama/API](evidence/frontend-qa/pr135-undo/1e15a06/results.json)

GitHub açık ve kapalı kayıtlarında aynı belirti bulunmadı. #113, deneme aboneliğini düzenleme formundan iptal ederken Undo'nun hiç sunulmamasını, #102 ise deneme iptal metnini kapsıyor. Bu regresyonda satır eyleminden sonra Undo önce görünüyor ve para birimi değişince kayboluyor. [#113](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/113) · [#102](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/102) · [EN Undo görünürken](evidence/frontend-qa/pr135-undo/1e15a06/en-US-cancelled-switch-before.png) · [EN USD sonrası](evidence/frontend-qa/pr135-undo/1e15a06/en-US-cancelled-switch-after-switch.png) · [TR USD sonrası](evidence/frontend-qa/pr135-undo/1e15a06/tr-TR-paused-switch-after-switch.png) · [İngilizce bug taslağı](evidence/frontend-qa/pr135-undo/github-bug-draft.md) · [Request Changes taslağı](evidence/frontend-qa/pr135-undo/github-135-request-changes-draft.md)


## 13 Aralık 2026 · #146 ve #147 bağımsız frontend regresyonu

Chrome 158 ile ayrı production derlemelerinde geçici SQLite ve sentetik hesap kullandım. SMTP ve scheduler kapalıydı. Oturum ve imzalama anahtarı korunarak hesap sayısı sıfır olan veritabanına geçildi.

| Beklenti | develop fe3e0c6 | PR #147 1a42902 |
|---|---|---|
| Hesapsız oturumda Pause, EN/TR | **Başarısız** · PATCH 404, boş liste, yenilemede oturum açık | **Başarılı** · PATCH 401, oturum temizlendi, yerelleştirilmiş mesaj ve giriş ekranı gösterildi. Eski hesap verisi görünmedi. Yenilemede oturum kapalı kaldı. |
| Geçerli oturum ve CRUD | Başarılı | Başarılı |

Her iki sürümde giriş, yenileme, çıkış ve yeniden giriş başarılı. Ekleme 201, 100 TRY’den 125 TRY’ye düzenleme 200, Pause ve Resume 200, silme 204. Yenileme sonrası PAUSED satırı korundu. Aktif sayı 0, aylık 0 TRY ve takvimde ödeme yoktu. Resume ile 1 aktif, 125 TRY ve takvim ödemesi geri geldi. Silme sonrası üç ekran boştu.

İki sürümde de Vitest 239/239, satır kapsamı %97,64, production build ve mevcut E2E smoke 57/57 başarılı. İlk turda boş takvim seçicisi düzeltildi ve geçerli oturum turu tekrarlandı.

#147 frontend açısından onaylanabilir. Backend incelemesi Baran’da. #146 için genel geçiş kararı verilmedi. Render disk kalıcılığı ve gerçek veri kaybının nedeni doğrulanmadı. Mona’nın ortam kontrolü ve nihai sürüm testi bekleniyor.

[QA evidence](evidence/frontend-qa/2026-12-13/qa146-147/README.md) · [147](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/147#issuecomment-7670464277) · [146](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/146#issuecomment-7670464639) · [133](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/133#issuecomment-7670465041)


## 13 Aralık 2026 · #69 Windows banner kapanış kontrolü

**Manuel PASS.** Develop fe3e0c6, yerel production build, ayrı görünür Chrome profili, geçici SQLite, SMTP ve scheduler kapalı. QA69-3e401f aboneliğinin 14 Aralık ödemesi için bir gün önce hatırlatma ayarlandı. İzin granted, 13.30.00 TSİ’de tek Notification çağrısı, tek oluşturma ve tek show olayı kaydedildi. Error olayı yoktu.

Bildirim açık hazır onayından önce oluştu. Gözlemci geçici Windows banner’ını gördüğünü sonradan doğruladı. Önceki bf79d20 Bildirim Merkezi ve aynı gün tekrar engeli kontrolleri PASS olarak korundu. Bu koşuda tekrarlanmadı. Önceki FAIL kaydı geçerliliğini tarihsel sonuç olarak koruyor. Mona’nın DevOps doğrulamasıyla birlikte belgelenmiş kapsam kapanış incelemesine hazır. Meriç bilgilendirildi.

[Events](evidence/frontend-qa/2026-12-13/banner69/events.jsonl) · [Manual observation](evidence/frontend-qa/2026-12-13/banner69/observation.md) · [QA #69](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7670834586) · [DevOps](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7660917883) · [Notification Center / dedup](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7659083672) · [Prior FAIL](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7475572267)


## 13 Aralık 2026 · #67, #75 ve #68 dönem sınırları

Chrome 158 ve geçici SQLite ile fe3e0c6 üzerinde 13 Aralık sabit tarihli EN/TR kontrolleri yapıldı. Yaklaşan ödemeler için ayrıca 23 Aralık kullanıldı.

- **#67 PASS** · SRS v0.6 kapsamında aylık 120 TRY, 25 Aralık yenileme ve 24/25/31 Aralık deneme sonu kabul edildi. İki tarih yenileme sonrası korundu. İlk ücretli ödeme sırasıyla 25 Aralık, 25 Aralık ve 25 Ocak. Son örnekte kart hâlâ 25 Aralık yenilemesini gösteriyor. SRS v0.7 ilk ücret gösterimi ayrı bir gereksinim ve bu sürümde karşılanmıyor.
- **#75 PASS** · Aralık 2026–Kasım 2027 dönemi için ilk 11 ay sıfır, son ay 120 TRY. 14 aylık API toplamı 1.200 TRY. Dönem dışı kayıtlar korundu.
- **#68 Görüntülenen dönem PASS** · Kasım sonunda ileri düğmesi pasif. **REQUIREMENT CLARIFICATION NEEDED**. İleri gezinme sınırı için Şule’ye soruldu.

[Boundary evidence](evidence/frontend-qa/2026-12-13/boundaries/README.md) · [#67](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/67#issuecomment-7671244638) · [#75](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/75#issuecomment-7671244980) · [#68](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/68#issuecomment-7671245283) · [#102](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/102) · [#114 cancellation retest](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/114#issuecomment-7477027580)

[Revised SRS](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/a9b27e2/docs/sprint-3/SRS.md) · [#149](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/149) · [#150](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/150) — first-charge display and Android notification changes were not tested in this evidence set. Render persistence remains unverified.
