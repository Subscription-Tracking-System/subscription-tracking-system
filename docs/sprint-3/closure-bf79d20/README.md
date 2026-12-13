# Sprint 3 · Frontend QA arşivi

[Kaynak aday](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/bf79d20eb64cd41c34104e2fa209a3d26eb6b578) · [Rapor](../TEST_REPORT.md) · [RTM](../FRONTEND_RTM.md)

12 Aralık 2026 sonuçları yerel production derlemesine aittir. Release sonrası canlı smoke bu kapsama dahil değildir. GitHub CI ve Windows JSONL kayıtları olay anını gösterir. Windows için son manuel gözlem [ayrı kaydedildi](windows69/3850b7-observation.md). Yerel loglarda kullanıcı yolları ve port çıkarıldı. Görsel dosya adları yerel arşiv kimlikleridir. Ham görüntülerden yalnız [mobil örnek](../evidence/frontend-qa/2026-12-12/pr133-bf79d20/smoke/13-mobile-list.png) eklendi.

## Önceki sonuçların izlenmesi

- #139 ilk aday 73290e8 üzerinde 32/40. [#140](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/140#issuecomment-7633671059) ve [#141](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/141#issuecomment-7633671402) düzeltmelerinden sonra d27d61b ve bf79d20 üzerinde 40/40.
- [#137](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/137#issuecomment-7617808028) ve [#132](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/132#issuecomment-7595639085) ilk hata kayıtları ve retestleri ayrı tutuldu.
- [Windows ilk FAIL](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7475572267) korunuyor. [Son gözlem](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/69#issuecomment-7659083672) bildirim merkezi ve abonelik adı PASS, banner Not Verified. Yenileme kontrolü ayrı headless oturumda PASS.
- Figma Blocked. Virgül ayarlı masaüstü Excel’de CSV otomatik açma Not Run. Dosya yapısının kontrolü bu sonucu değiştirmiyor.

## Kontrast kayıtları

[İlk liste](contrast-review.csv) başlıktan sonra 1 tabanlıdır. [Kararlar](verification/decisions.csv) · [Gruplar](verification/groups.csv) · [Aday kümeler](verification/pending-patterns.csv) · [Ölçümler](verification/computed.json) · [Özet](verification/summary.json).

Chrome 158.0.8127.108, 1366 × 844, 20 görünüm. Metin gizlendiğinde arka plan pikselleri CSS rengiyle ve ekran alanı eski görüntüyle karşılaştırıldı. Normal metinde 4,5:1, büyük metinde 3:1 uygulandı. 24 Pass, 0 Fail, 712 Not Verified. Belirsiz gruplara ortak karar atanmadı. Tam AA uyumu doğrulanmadı.
