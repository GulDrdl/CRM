# CRM Uygulaması Mülakat Soru-Cevap Seti (59 Adet)

Bu doküman, projedeki gerçek teknik kararlar (Flask + SQLAlchemy + Alembic + React + Vite + Tailwind + Chart.js) baz alınarak hazırlanmıştır.

## 1) Frontend (8)

### 1. [J] React’te `useEffect` neden kullanılır?
**Cevap:** Sayfa açıldığında API çağrısı gibi yan etkileri tetiklemek için kullanılır.  
**CRM Örneği:** Customer dashboard’da ilk yüklemede `/api/customer/dashboard` çağrısı.

### 2. [J] `useState` ile form yönetimi neden tercih edilir?
**Cevap:** Input değerlerini kontrollü şekilde yönetip tek kaynaktan güncellemeyi sağlar.  
**CRM Örneği:** Profil güncelleme formunda `profileForm` state’i.

### 3. [M] `axios` ile hata yönetiminde en doğru yaklaşım nedir?
**Cevap:** `try/catch` içinde `err.response?.data?.error` fallback’iyle kullanıcıya net mesaj dönmek gerekir.  
**CRM Örneği:** Dashboard ve analytics ekranlarında toast/error kartları.

### 4. [M] Neden role-based route koruması gerekir?
**Cevap:** Yetkisiz kullanıcıların admin ekranlarına erişimini engeller.  
**CRM Örneği:** Admin ve customer layout/route ayrımı.

### 5. [M] Responsive dashboard tasarımında temel prensip nedir?
**Cevap:** Mobile-first grid/flex ve breakpoint bazlı yeniden akış.  
**CRM Örneği:** Admin/customer dashboard kartlarının `sm/md/xl` kırılımları.

### 6. [S] Chart.js’te multi-dataset yönetirken nelere dikkat edilir?
**Cevap:** Dataset türleri (`scatter`, `line`, `bar`), eksen ID’leri ve tooltip callback’leri tutarlı olmalıdır.  
**CRM Örneği:** Churn bar + calls line kombinasyonu.

### 7. [J] `useMemo` ne zaman kullanılmalı?
**Cevap:** Hesaplama maliyetini azaltmak ve gereksiz re-render’ı önlemek için derived data’da.  
**CRM Örneği:** Analytics filter query params üretimi.

### 8. [S] Frontend’de teknik borç nasıl azaltılır?
**Cevap:** Tekrarlayan component pattern’leri (`AnalyticsCard`), sabit stil sınıfları ve ortak yardımcılar ayrıştırılır.

## 2) Backend (10)

### 9. [J] Flask’ta Blueprint neden kullanılır?
**Cevap:** Modüler route yapısı sağlar, domain bazlı ayrımı kolaylaştırır.  
**CRM Örneği:** `admin/analytics`, `admin/segments`, `customer` route grupları.

### 10. [M] Service layer neden önemlidir?
**Cevap:** Route’ları inceltir, iş kurallarını merkezi ve test edilebilir hale getirir.  
**CRM Örneği:** `segmentation_service`, `admin_analytics_service`.

### 11. [M] ORM ile aggregate sorgularda dikkat edilmesi gereken nedir?
**Cevap:** `group_by`, `avg`, `sum` ve null güvenliği doğru kullanılmalıdır.

### 12. [S] Neden business logic route içinde yazılmamalı?
**Cevap:** Bakım maliyeti ve tekrar artar; API katmanı sadece orkestrasyon yapmalıdır.

### 13. [J] JSON response sözleşmesi neden kritiktir?
**Cevap:** Frontend’in beklediği alanlar sabit olmalıdır; kırılmalar UI hatasına dönüşür.

### 14. [M] Hata kodları nasıl seçilmeli?
**Cevap:** Yetki problemi `403`, bulunamadı `404`, doğrulama `400`, sunucu `500` gibi semantik kodlar kullanılmalı.

### 15. [S] Büyük endpoint’lerde performans nasıl izlenir?
**Cevap:** Query sayısı, response süresi, N+1 ve gereksiz dönüşüm noktaları ölçülür.

### 16. [M] Null-safe dönüşüm neden önemlidir?
**Cevap:** `None` kaynaklı tip hatalarını engeller; dashboard hesaplarında kararlılık sağlar.

### 17. [S] Route-service-model ayrımı nasıl test edilir?
**Cevap:** Birim testte service, entegrasyon testte route ve DB birlikte doğrulanır.

### 18. [J] Backend’de tutarlılık için naming standard neden gerekli?
**Cevap:** API alanları ve model alanları arasında zihinsel eşleşmeyi hızlandırır.

## 3) Auth & Security (7)

### 19. [J] JWT neden kullanılır?
**Cevap:** Stateless kimlik doğrulama sağlar, ölçeklenebilir API kullanımını kolaylaştırır.

### 20. [M] `@jwt_required()` tek başına yeterli mi?
**Cevap:** Hayır; role kontrolü de gerekir. Token geçerli olsa bile admin olmayan engellenmelidir.

### 21. [M] Şifre değiştirme endpoint’inde minimum güvenlik ne olmalı?
**Cevap:** Mevcut şifre doğrulaması, güçlü yeni şifre kuralı, rate limit ve audit log.

### 22. [S] Email değişiminde neden zorunlu tekrar login gerekebilir?
**Cevap:** Kimlik temelli claim değiştiğinde token’ın güncellenmesi güvenlik tutarlılığı sağlar.

### 23. [M] XSS/CSRF tarafında SPA + JWT’de temel önlemler nelerdir?
**Cevap:** Output escaping, güvenli token saklama stratejisi, CORS politikası ve hassas endpoint doğrulamaları.

### 24. [S] Yetki ihlali loglaması neden önemlidir?
**Cevap:** Güvenlik olay analizi ve anomali tespiti için gerekli iz bırakır.

### 25. [J] Neden tüm hatalarda detaylı stack trace dönülmez?
**Cevap:** Bilgi sızıntısını önlemek için kullanıcıya genel, loglara detay mesaj yazılır.

## 4) Analytics (6)

### 26. [M] Scatter + trend line birlikte neden kullanılır?
**Cevap:** Nokta dağılımı bireysel davranışı, trend line genel ilişki yönünü gösterir.

### 27. [M] Churn ayrımıyla renk kodlama ne sağlar?
**Cevap:** Segmentler arası farkı görsel olarak hızlı ayırt etmeyi sağlar.

### 28. [J] Tooltip neden özelleştirilir?
**Cevap:** Ham sayı yerine anlamlı iş bilgisi (müşteri, churn, metric) sunar.

### 29. [S] Çok eksenli grafikte (`y`, `y1`) risk nedir?
**Cevap:** Ölçek farkı yanlış yorum üretir; eksen başlıkları ve legend açık olmalıdır.

### 30. [M] Filtreli analytics’te backend mi frontend mi hesaplamalı?
**Cevap:** Ağır hesap backend’de, görsel dönüşüm frontend’de olmalıdır.

### 31. [J] “No data” durumu neden ayrı ele alınır?
**Cevap:** Kullanıcı boş ekran yerine aksiyon alabileceği net geri bildirim görür.

## 5) Segmentation (5)

### 32. [M] Segmentasyonun temel girdileri nelerdir?
**Cevap:** Satın alma, churn riski, email açılma, login sıklığı, session süresi gibi davranış metrikleri.

### 33. [M] Neden percentile/median tabanlı eşikler kullanılır?
**Cevap:** Veri dağılımına uyum sağlar, sabit threshold’a göre daha dengeli ayrım üretir.

### 34. [S] Rule-based segmentasyonun zayıf yanı nedir?
**Cevap:** Veri değişiminde kurallar hızla eskir; düzenli kalibrasyon gerekir.

### 35. [J] Segment sonucu hangi alanlara yazılır?
**Cevap:** Müşteri üzerinde `segment_name` ve `segment_category` alanlarına.

### 36. [M] Segmentasyon neden yeniden hesaplanabilir olmalı?
**Cevap:** Yeni veri geldikçe müşteri davranışı değişir; statik segment yanlış karar üretir.

## 6) Data & Migrations (6)

### 37. [J] Alembic migration neden gerekir?
**Cevap:** Şema değişikliklerinin versiyonlu, geri alınabilir ve ekip uyumlu yönetimi için.

### 38. [M] Migration yazarken en kritik kural nedir?
**Cevap:** Geri dönüş (`downgrade`) planını en baştan düşünmek.

### 39. [M] Legacy kolon silmeden önce ne yapılmalı?
**Cevap:** Kod araması, kullanım analizi, veri taşıma planı ve rollout stratejisi.

### 40. [S] Büyük tabloda migration riski nasıl azaltılır?
**Cevap:** Parçalı geçiş, lock süresi azaltımı ve bakım penceresi planı.

### 41. [J] Seed/import script’leri neden önemlidir?
**Cevap:** Ortamlar arası test verisi tutarlılığı sağlar.

### 42. [M] Model-migration drift nasıl yakalanır?
**Cevap:** CI’de migration kontrolü, otomatik schema diff ve startup doğrulamaları.

## 7) Debugging & Performance (6)

### 43. [J] API yavaşsa ilk neye bakılır?
**Cevap:** Endpoint süreleri, DB query sayısı, dış servis gecikmeleri.

### 44. [M] N+1 problemi nasıl anlaşılır?
**Cevap:** Liste endpoint’te satır sayısıyla artan query paterni gözlenir.

### 45. [M] Frontend’de gereksiz render nasıl azaltılır?
**Cevap:** State’i parçalamak, memoization ve ağır hesapları render dışına taşımak.

### 46. [S] Analytics endpoint optimizasyonu için ne yapılır?
**Cevap:** DB tarafında aggregate push-down, cache ve ön-hesaplama stratejileri.

### 47. [S] Prod hata ayıklamada temel yaklaşım nedir?
**Cevap:** Repro adımı, korelasyon ID, yapılandırılmış log ve metrik tabanlı inceleme.

### 48. [J] “Works on my machine” problemi nasıl çözülür?
**Cevap:** Versiyon sabitleme, ortak env dosyaları ve otomatik kurulum adımları.

## 8) Product & System Design (6)

### 49. [M] CRM’de en kritik domain sınırı nedir?
**Cevap:** Müşteri yaşam döngüsü (acquisition-retention-churn) etrafında bounded context tanımı.

### 50. [S] Monolith mi microservice mi?
**Cevap:** Bu ölçek için modüler monolith daha düşük operasyon maliyetiyle hızlı iterasyon sağlar.

### 51. [S] Analytics’i gerçek zamanlı yapmak gerekir mi?
**Cevap:** İş ihtiyacına bağlı; çoğu KPI için near-real-time yeterlidir.

### 52. [M] Segmentasyon çıktısı üründe nasıl değer üretir?
**Cevap:** Kampanya hedefleme, churn önleme ve müşteri başına gelir artışı sağlar.

### 53. [S] Teknik karar önceliği nasıl verilir?
**Cevap:** Kullanıcı etkisi, risk, efor ve geri döndürülebilirlik skorlanarak.

### 54. [J] Dashboard’da hangi KPI’lar önceliklenir?
**Cevap:** İş sonucuna en yakın metrikler: churn, satın alma, dönüşüm, session kalite sinyalleri.

## 9) Behavioral (5)

### 55. [J] Üretimde hata yaptığınızda nasıl hareket edersiniz?
**Cevap:** Etkiyi durdurur, rollback/mitigation uygular, kök nedeni dokümante ederim.

### 56. [M] Çatışan önceliklerde nasıl karar verirsiniz?
**Cevap:** İş etkisi ve teknik risk matrisiyle paydaşları hizalarım.

### 57. [M] Code review’de neye odaklanırsınız?
**Cevap:** Doğruluk, okunabilirlik, güvenlik, performans ve test kapsaması.

### 58. [S] Junior geliştiriciyi nasıl mentorlarsınız?
**Cevap:** Küçük teslimatlar, net acceptance criteria ve hızlı geri bildirim döngüsü kurarım.

### 59. [S] Bir özelliğin başarılı olduğunu nasıl anlarsınız?
**Cevap:** Önceden tanımlı ürün metriklerinde ölçülebilir iyileşme ve operasyonel hata azalmasıyla.

---

## Hızlı Kullanım Notu
- Mülakatta ideal format: **Kısa cevap (1 cümle) + Neden (1 cümle) + Bu CRM’de örnek (1 cümle).**
- Senior sorularda ek olarak: **trade-off** ve **risk azaltma planı** mutlaka belirtilmeli.
