# S4-M01 · Physical Android · NOT VERIFIED

Before starting, match the active Render SHA to the tested candidate and reconcile live assets. Record deploy ID and UTC activation time in a copy of android.csv. Check the same record after testing. Keep evidence from different deployments separate. After the same-account test, repeat with two authorized synthetic accounts and record the switch, visible banner counts, timestamps and tap targets. A single visible banner cannot rule out duplicate browser requests. Do not use the controlled worker interception on the phone.

1. Gerçek telefon modeli, Android ve Chrome sürümü, tarih, saat dilimi ve dağıtım kimliğini android.csv kopyasına yaz. Normal Chrome sekmesi kullan. Siteyi aç, kişisel veri içermeyen yetkili test hesabıyla gir. Gerçek abonelik veya ödeme bilgisi girme.
2. Android ayarlarında Chrome bildirimlerini aç. Rahatsız Etmeyin ve kilit ekranı gizliliği durumunu kaydet. Chrome site izinlerinde yalnızca test alanının bildirim iznini başlangıçta sor durumuna getir. Önceden açık sekmeleri kapat.
3. Henüz abonelik yokken bildirim ayarlarında tarayıcı bildirimlerini etkinleştir, 1 gün önce seç ve kaydet. İzin ver. Ayarları tekrar açıp Deneme bildirimi gönder seçeneğine dokun. Uygulama mesajını ve Android bildirim perdesinde Abonelik Takip Sistemi bildirimini ayrı kaydet. Dokununca uygulamaya dönüşü kontrol et.
4. Deneme bildirimini temizle. Aynı hesapta ikinci sekmeyi aç. İlkinde yarın ödeme tarihli benzersiz QA isimli abonelik oluştur. İki sekmeyi sırayla ön plana getirip yenile. İlk görünümü, aynı gün tekrar açınca yeni uyarı oluşup oluşmadığını ve saatleri kaydet. Aynı etiket bir bildirimin üzerine yazabilir. Görünür tek bildirim çağrı sayısını kanıtlamaz.
5. İsteğe bağlı ayrı koşulda site iznini sıfırla. İstemi kapatınca yeniden denemeyi, açıkça reddedince engel mesajını kontrol et. Sistem istemi görünmezse nedeni ve ayarı kaydet. Test edilmeyen adımı NOT VERIFIED bırak.
6. Başka bildirimleri ve hesap bilgilerini kırparak ekran kanıtlarını yerelde tut. Test verisini temizle ve değişen izinleri geri al. Arka planda sunucu push teslimatı bu akışın dışında.

PASS için beklenen davranışı cihazda gör. Tersini görürsen FAIL, gözlem sonuçsuzsa INCOMPLETE kullan. Sürüm doğrulanmadan final kabul verme.
