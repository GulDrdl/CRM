# CRM.2 Uygulama Yol Haritası (Başlatıldı)

Bu doküman gereksinimlerin geliştirme iş paketlerine dönüştürülmüş halidir.

## Sprint 0 — Analiz ve Temel Stabilizasyon

### Hedef
Mevcut sistemi kırmadan güvenlik ve tutarlılık risklerini azaltmak.

### İş Paketleri

1. Auth ve yetki akışlarının sözleşme doğrulaması
   - Giriş/çıkış/rol kontrolü uçlarının tek tablo halinde dokümantasyonu
   - Başarı/hata response şemalarının netleştirilmesi
2. Konfigürasyon hardening
   - Prod için secret ve mail ayarlarının env zorunluluğu
   - Geliştirme/prod ayrımı
3. API hata standardı
   - Ortak hata formatı: code, message, details, trace_id

### Çıktı
- Uygulama kırılmadan daha güvenli ve öngörülebilir API davranışı

---

## Sprint 1 — Güvenlik Sertleştirme

### Hedef
Kritik güvenlik açıklarını minimize etmek.

### İş Paketleri

1. Rate limiting
   - Özellikle login, forgot-password, email gönderim uçları
2. Login lockout
   - Belirli deneme üstünde geçici blok
3. JWT yaşam döngüsü iyileştirme
   - Access + refresh token modeli (rotasyon)
4. CORS allowlist
   - Prod domain listesi dışında erişim engeli

### Kabul Kriterleri
- Brute-force denemeleri sınırlanmalı
- Yenileme tokenı çalınma senaryolarına karşı rotasyon çalışmalı

---

## Sprint 2 — Operasyonel Ölçek ve Dayanıklılık

### Hedef
Yoğun kullanımda mail/analitik/import süreçlerini dayanıklı hale getirmek.

### İş Paketleri

1. Async queue altyapısı
   - Mail gönderimi queue üzerinden çalışmalı
2. Retry + dead letter stratejisi
3. Zamanlanmış metrik işleri için gözlemlenebilirlik
   - Job süresi, başarı/başarısızlık oranı
4. Toplu içe aktarma iyileştirmeleri
   - Hata raporu çıktısı (dosya bazlı)

### Kabul Kriterleri
- Mail gönderimi API yanıtını bloklamamalı
- Başarısız işlerde otomatik retry uygulanmalı

---

## Sprint 3 — Analitik ve Raporlama Genişletme

### Hedef
Karar destek kabiliyetini artırmak.

### İş Paketleri

1. Tarih aralığı filtreleri
2. Cohort ve funnel analizi
3. Export (CSV/XLSX/PDF)
4. Dashboard cache katmanı

### Kabul Kriterleri
- Büyük veri setinde dashboard yanıtı kabul edilebilir sürede kalmalı
- Tüm grafikler filtrelerle tutarlı güncellenmeli

---

## Sprint 4 — Ürünleşme ve UX İyileştirme

### Hedef
Kullanıcı deneyimi ve kurumsal uyumluluğu artırmak.

### İş Paketleri

1. Erişilebilirlik (A11y)
2. Çoklu dil desteği
3. Admin audit trail ekranı
4. Kampanya otomasyonu

### Kabul Kriterleri
- Kritik yönetim ekranlarında erişilebilirlik kontrolleri geçmeli
- Admin işlemlerinin geriye dönük izlenebilir kaydı olmalı

---

## Teknik Borç Takibi (Sürekli)

1. Legacy route ve kullanılmayan sayfaların temizliği
2. README ve gerçek kod davranışının uyumlu hale getirilmesi
3. Test kapsamının artırılması (unit + integration)

---

## Uygulama Durumu

- [x] Gereksinim dokümanı oluşturuldu: docs/gereksinimler-tr.md
- [x] Yol haritası oluşturuldu: docs/uygulama-yol-haritasi-tr.md
- [ ] Sprint 0 teknik görevlerinin issue bazında açılması
- [ ] Öncelikli güvenlik maddelerinin kod implementasyonu
