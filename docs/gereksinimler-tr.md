# CRM.2 Gereksinim Dokümanı (TR)

Bu doküman, CRM.2 uygulamasının **işlevsel** ve **işlevsel olmayan** gereksinimlerini, ayrıca ürün büyüdükçe eklenmesi önerilen **gelecek faz gereksinimlerini** içerir.

## 1) Amaç ve Kapsam

- Amaç: Admin ve müşteri kullanıcıları için tek platformda müşteri yönetimi, iletişim, segmentasyon, analitik ve operasyonel takip sağlamak.
- Kapsam:
  - Backend: Flask API, servis katmanı, veri modeli, migration
  - Frontend: React tabanlı admin/müşteri arayüzü
  - Güvenlik: JWT tabanlı kimlik doğrulama ve rol bazlı yetki

---

## 2) Kullanıcı Rolleri

- **Admin**
  - Müşteri yönetir, not ekler, segment/kpi/analitik görüntüler, e-posta süreçlerini yönetir.
- **Customer**
  - Kendi profilini yönetir, şifre değiştirir, destek talebi iletir, portal metriklerini görür.

---

## 3) Mevcut İşlevsel Gereksinimler (Functional)

## 3.1 Kimlik Doğrulama ve Yetkilendirme

1. Sistem admin ve müşteri girişini desteklemelidir.
2. Başarılı giriş sonrası JWT token üretmelidir.
3. Korumalı uç noktalar token doğrulaması yapmalıdır.
4. Rol bazlı erişim kontrolü uygulamalıdır (admin/customer).
5. Logout işleminde token geçersizleştirme (blocklist) uygulanmalıdır.
6. Şifre unutma/sıfırlama akışları desteklenmelidir.
7. Kullanıcı pasif ise veya token kimliği güncel kullanıcı bilgisi ile uyuşmuyorsa erişim engellenmelidir.

## 3.2 Müşteri Portalı

1. Müşteri kendi profilini görüntüleyebilmelidir.
2. Müşteri profil alanlarını güncelleyebilmelidir (ad, soyad, iletişim vb.).
3. Profil güncellemede veri doğrulama yapılmalıdır (e-posta, telefon, yaş, şehir/ülke vb.).
4. Müşteri şifresini değiştirebilmelidir.
5. Müşteri destek mesajı gönderebilmelidir.
6. Portal dashboard’da müşteriye ait metrikler gösterilmelidir (giriş sıklığı, satın alma, oturum davranışları vb.).

## 3.3 Admin Müşteri Yönetimi

1. Admin müşteri listesi alabilmelidir.
2. Listeleme arama, filtreleme ve sayfalama desteklemelidir.
3. Admin yeni müşteri oluşturabilmelidir.
4. Admin mevcut müşteriyi güncelleyebilmelidir.
5. Admin müşteriyi silebilmelidir.
6. Admin müşteriyi aktif/pasif durumuna alabilmelidir.
7. Admin müşteri detayını görüntüleyebilmelidir.
8. Admin müşteri notları ekleyebilmeli/güncelleyebilmeli/silebilmelidir.

## 3.4 Admin Kullanıcı Yönetimi

1. Admin kullanıcıları listeleyebilmelidir.
2. Admin kullanıcıların aktiflik durumunu yönetebilmelidir.

## 3.5 E-posta ve İletişim

1. Admin tekil e-posta gönderebilmelidir.
2. Admin toplu e-posta gönderebilmelidir.
3. Müşteri iletişim/destek formları admin tarafına iletilmelidir.
4. E-posta gönderimleri loglanmalıdır (durum, hata, deneme sayısı, zaman damgası).
5. Şablon tabanlı e-posta içeriği en az müşteri adı değişkenini desteklemelidir.

## 3.6 KPI, Segmentasyon ve Analitik

1. Sistem genel KPI verilerini üretebilmelidir.
2. Müşteriler segmentlere ayrılabilmelidir.
3. Segment dağılımları ve performans göstergeleri görüntülenebilmelidir.
4. Admin analitik ekranında filtreleme olmalıdır (örn. ülke, cinsiyet, signup quarter).
5. Analitikte en az aşağıdaki görünümler bulunmalıdır:
   - İndirim etkisi
   - Sepet/iadeye dayalı risk analizi
   - Oturum-satın alma ilişkisi
   - Destek çağrısı ve churn ilişkisi
50
## 3.7 Etkinlik ve Metrik Hesaplama

1. Sistem kullanıcı etkinliklerini kaydetmelidir (login/logout/purchase vb.).
2. Bu etkinliklerden türetilen müşteri metriklerini hesaplamalıdır.
3. Metrikler event sonrası veya toplu yeniden hesaplama ile güncellenebilmelidir.
4. Periyodik (zamanlanmış) yeniden hesaplama görevi çalıştırılabilmelidir.

## 3.8 Veri İçe Aktarma ve Bootstrap

1. Sistem başlangıçta varsayılan admin hesabını hazırlayabilmelidir.
2. CSV dosyasından müşteri içe aktarma yapılabilmelidir.


---

## 4) Mevcut İşlevsel Olmayan Gereksinimler (Non-Functional)

## 4.1 Güvenlik

1. Parolalar düz metin olarak saklanmamalı; hashlenmiş tutulmalıdır.
2. Tüm korumalı uçlar JWT doğrulaması ile korunmalıdır.
3. Rol dışı erişimler reddedilmelidir.
4. Şifre sıfırlama yanıtları bilgi sızdırmayacak şekilde tasarlanmalıdır.
5. Prod ortamda secret ve mail kimlik bilgileri ortam değişkenlerinden yönetilmelidir.
6. CORS politikası prod ortamda allowlist mantığıyla sınırlandırılmalıdır.

## 4.2 Performans

1. Büyük listelerde sayfalama zorunlu olmalıdır.
2. Dashboard ve analitikte gereksiz tekrar sorgular azaltılmalıdır.
3. Toplu işlemlerde batch yaklaşımı kullanılmalıdır.
4. Ağ gecikmesine karşı frontend istekleri paralel ve kontrollü yönetilmelidir.

## 4.3 Kullanılabilirlik (UX)

1. Form doğrulama hataları kullanıcıya anlaşılır mesajlarla gösterilmelidir.
2. Başarı/hata bildirimleri tutarlı olmalıdır.
3. Dashboard ekranı admin için hızlı karar vermeyi destekleyecek özet görünüm sunmalıdır.
4. Mobil görünümde temel yönetim akışları kullanılabilir olmalıdır.

## 4.4 Bakım Yapılabilirlik

1. Route-Service-Model ayrımı korunmalıdır.
2. Veritabanı değişiklikleri migration ile yönetilmelidir.
3. Kod yapısı modüler ve test edilebilir olmalıdır.
4. Teknik borç oluşturan yinelenen akışlar sadeleştirilmelidir.

## 4.5 Ölçeklenebilirlik ve Operasyon

1. Arka plan işlerinin (mail, metrik hesaplama) büyümeye dayanıklı çalışması sağlanmalıdır.
2. İşlem logları ve hata takibi merkezi olarak izlenebilmelidir.
3. Veri büyüdüğünde sorgu maliyeti kontrol altında tutulmalıdır.

---

## 5) Gelecek Faz İçin Olası Ek Gereksinimler

## 5.1 Yüksek Öncelik

1. **Güvenlik sertleştirme**
   - Rate limiting
   - Login deneme sınırı / account lockout
   - MFA (özellikle admin)
   - Refresh token + rotation
2. **Asenkron işlem altyapısı**
   - Queue/worker (mail, batch analytics, import)
   - Retry/backoff politikaları
3. **Audit trail**
   - Admin kritik işlemlerinin değiştirilemez log kaydı
4. **Gözlemlenebilirlik**
   - Merkezi loglama, metrik ve alarm mekanizması

## 5.2 Orta Öncelik

1. **Gelişmiş analitik**
   - Tarih aralığı filtreleri
   - Cohort/funnel görünümleri
   - Export (CSV/XLSX/PDF)
2. **Kampanya otomasyonu**
   - Segment tetikleyicili otomatik gönderimler
   - Şablon kütüphanesi
3. **A11y ve i18n**
   - Erişilebilirlik (WCAG temel uyumluluk)
   - Çoklu dil desteği
4. **API standardizasyonu**
   - Versiyonlama
   - Tutarlı hata sözleşmesi

## 5.3 Düşük Öncelik

1. Churn tahmin modeli
2. Müşteri yaşam boyu değer (CLV) tahmini (yeniden tasarlanmış metodoloji ile)
3. A/B test altyapısı
4. Self-service rapor tasarlayıcı

---

## 6) Önerilen Uygulama Yol Haritası

## Faz 1 (Stabilizasyon)

- Güvenlik hardening (CORS, secret yönetimi, rate limit)
- API sözleşme temizliği ve dokümantasyon
- Kritik akışlara temel testler

## Faz 2 (Operasyonel Ölçek)

- Async job/queue entegrasyonu
- Mail ve analytics işlerinin ayrıştırılması
- Gözlemlenebilirlik (log + alarm)

## Faz 3 (Ürün Genişleme)

- Gelişmiş analitik + rapor export
- Kampanya otomasyonu
- Tahminleme ve öneri modülleri

---

## 7) Kabul Kriteri Örnekleri (Özet)

1. Admin, müşteri listesinde filtre + sayfalama ile 1 sn altında ilk sonuçları görebilmelidir (lokal benchmark koşullarında).
2. Geçersiz token ile korumalı uçlara erişimde sistem 401 döndürmelidir.
3. Pasif kullanıcı giriş denemesinde sistem erişimi reddetmelidir.
4. Analitik filtreleri değiştiğinde grafik verileri seçili filtreye göre güncellenmelidir.
5. Toplu e-posta sürecinde her alıcı için log kaydı oluşmalıdır.

---

## 8) Notlar

- Bu doküman mevcut kod tabanındaki davranışları baz alır.
- README’de bulunan ancak kodda tam karşılığı net olmayan bazı modüller, ileri faz “gap” analizi ile kesinleştirilmelidir.
