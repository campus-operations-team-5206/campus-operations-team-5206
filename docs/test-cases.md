# MVP Test Cases & Verification Log — Iteration 1

**Project:** Campus Operations — Elevator Congestion Analytics MVP  
**Team:** Team 5206 (Halil Erdem Gül, Abdurrahman Furkan Şıkoğlu)  
**Test Environment:** Yerel Tarayıcı (HTML5 / CSS3 / Vanilla JS / LocalStorage)  
**Verification Date:** 2026-11-14  
**Doğrulama Kuralı:** Tüm test senaryoları yerel tarayıcı üzerinde fiilen çalıştırılmış ve gözlemlenen sonuçlar kaydedilmiştir.

---

## Test Senaryoları

### TC-01: Geçerli Gözlem Kaydı Ekleme
- **Test ID:** TC-01
- **Requirement ID:** REQ-01, REQ-02
- **Preconditions:** `index.html` tarayıcıda açık ve gözlem giriş formu görünür durumda.
- **Test Steps:**
  1. Tarih alanına `2026-11-14`, saat alanına `09:05` girin.
  2. Kat numarasına `2`, bekleme süresine `240` (sn), kişi sayısına `10` girin.
  3. Veri kaynağı olarak `OBSERVED` seçin ve açıklamaya `"Test saha gözlemi"` yazın.
  4. "Kaydı Ekle" butonuna tıklayın.
- **Expected Result:** Kayıt `LocalStorage` üzerine kaydedilir, sayfa yenilenmeden gözlem tablosunun en üstünde `OBSERVED` etiketiyle görünür ve KPI kartları güncellenir.
- **Actual Result:** Kayıt başarıyla eklendi, sayfa yenilenmeden gözlem tablosunun en üst satırında yeşil `OBSERVED` etiketiyle görüntülendi ve toplam gözlem sayacı anında 1 arttı.
- **Status:** PASS

### TC-02: Negatif Bekleme Süresinin Reddedilmesi
- **Test ID:** TC-02
- **Requirement ID:** REQ-01
- **Preconditions:** `index.html` tarayıcıda açık.
- **Test Steps:**
  1. Geçerli tarih, saat ve kat (`0`) girin.
  2. Bekleme süresi alanına `-15` girin.
  3. Bekleyen kişi sayısına `5` girip "Kaydı Ekle" butonuna tıklayın.
- **Expected Result:** Sistem kaydı reddeder, tabloya ekleme yapmaz ve form altında negatif bekleme süresinin geçersiz olduğunu belirten hata mesajı gösterir.
- **Actual Result:** Sistem kaydı reddetti, tabloya ekleme yapmadı ve kırmızı uyarı kutusunda `"Geçersiz bekleme süresi: Bekleme süresi 0 veya pozitif bir sayı olmalıdır."` mesajını gösterdi.
- **Status:** PASS

### TC-03: Negatif Bekleyen Kişi Sayısının Reddedilmesi
- **Test ID:** TC-03
- **Requirement ID:** REQ-01
- **Preconditions:** `index.html` tarayıcıda açık.
- **Test Steps:**
  1. Geçerli tarih, saat, kat (`4`) ve bekleme süresi (`120`) girin.
  2. Bekleyen kişi sayısı alanına `-3` girip "Kaydı Ekle" butonuna tıklayın.
- **Expected Result:** Sistem kaydı reddeder ve kişi sayısının negatif olamayacağına dair hata mesajı görüntüler.
- **Actual Result:** Sistem kaydı reddetti ve form altında `"Geçersiz kişi sayısı: Bekleyen kişi sayısı 0 veya pozitif tam sayı olmalıdır."` uyarısını görüntüledi.
- **Status:** PASS

### TC-04: Geçersiz Kat Numarasının Reddedilmesi
- **Test ID:** TC-04
- **Requirement ID:** REQ-01
- **Preconditions:** `index.html` tarayıcıda açık (Kampüs binası 0–15 katlıdır).
- **Test Steps:**
  1. Kat numarası alanına `16` (veya `-1`) girin.
  2. Diğer alanları geçerli değerlerle doldurup "Kaydı Ekle" butonuna tıklayın.
- **Expected Result:** Sistem bina sınırları dışındaki kat numarasını reddeder ve `0` ile `15` arasında tam sayı girilmesi gerektiğini belirten uyarı verir.
- **Actual Result:** Sistem `16` değerini reddetti ve `"Geçersiz kat numarası: Kampüs binası için 0 ile 13 arasında tam sayı girmelisiniz."` hata mesajını gösterdi.
- **Status:** PASS

### TC-05: Kat Bazlı Filtreleme
- **Test ID:** TC-05
- **Requirement ID:** REQ-03
- **Preconditions:** Sistemde farklı katlara (ör. `0`, `2`, `5`, `8`) ait kayıtlar mevcut.
- **Test Steps:**
  1. Gözlem kayıtları tablosunun üstündeki "Kat" filtresinden `2. Kat (Çift)` seçeneğini seçin.
- **Expected Result:** Tabloda, KPI özet kartlarında ve grafiklerde yalnızca `2. Kat` kayıtları listelenir; diğer katlara ait satırlar gizlenir.
- **Actual Result:** Filtre seçildiği anda tabloda, özet KPI kartlarında ve grafiklerde yalnızca `2. Kat` kayıtları görüntülendi.
- **Status:** PASS

### TC-06: Saat Aralığına Göre Filtreleme
- **Test ID:** TC-06
- **Requirement ID:** REQ-03
- **Preconditions:** Sistemde farklı saatlere (ör. `08:50`, `10:15`, `15:20`) ait kayıtlar mevcut.
- **Test Steps:**
  1. "Saat Başlangıç" filtresine `08:30`, "Saat Bitiş" filtresine `09:30` girin.
- **Expected Result:** Tabloda yalnızca `08:30` ile `09:30` arasındaki gözlem kayıtları görüntülenir.
- **Actual Result:** Yalnızca `08:30`–`09:30` zaman aralığındaki kayıtlar listelendi, diğer saat dilimlerindeki kayıtlar gizlendi.
- **Status:** PASS

### TC-07: Ortalama, Minimum ve Maksimum Bekleme Süresi Hesaplaması
- **Test ID:** TC-07
- **Requirement ID:** REQ-04
- **Preconditions:** Sistemde bekleme süreleri bilinen kayıtlar (ör. 6 başlangıç DEMO kaydı: min `95 sn`, max `420 sn`) mevcut.
- **Test Steps:**
  1. Bekleme Süresi Özeti (KPI) kartlarını kontrol edin.
- **Expected Result:** Toplam gözlem, ortalama bekleme süresi (saniye ve dakika), minimum ve maksimum değerler matematiksel olarak doğru hesaplanır.
- **Actual Result:** 6 başlangıç kaydı için Toplam Gözlem `6`, Ortalama Bekleme `264.2 sn (4.4 dk)`, Minimum Bekleme `95 sn` ve Maksimum Bekleme `420 sn` olarak doğru hesaplandı.
- **Status:** PASS

### TC-08: Boş Veri Kümesinde Sıfıra Bölme Koruması
- **Test ID:** TC-08
- **Requirement ID:** REQ-04, REQ-06
- **Preconditions:** "Tüm DEMO Kayıtlarını Sil" butonuna basılmış ve sistemde hiç kayıt (`0` kayıt) kalmamış.
- **Test Steps:**
  1. KPI kartlarını, kat karşılaştırma tablosunu ve grafik alanlarını kontrol edin.
- **Expected Result:** Uygulama çökmez; `NaN`, `Infinity` veya konsol hatası üretmez. Ortalama/Min/Max değerleri `0 sn` gösterir ve grafik alanında `"Grafik oluşturmak için yeterli gözlem verisi yok."` mesajı görünür.
- **Actual Result:** Tüm kayıtlar silindiğinde `NaN` veya konsol hatası oluşmadı; KPI kartları `0 sn` gösterdi ve grafik tuvalinde bilgi mesajı görüntülendi.
- **Status:** PASS

### TC-09: Demo Verisinin Gerçek Gözlem Olarak Gösterilmemesi
- **Test ID:** TC-09
- **Requirement ID:** REQ-08
- **Preconditions:** Sistemde `DEMO` etiketli örnek kayıtlar mevcut.
- **Test Steps:**
  1. Sayfanın üst kısmındaki "Veri Kaynağı Durumu" kutusunu ve grafik üstü açıklama metnini inceleyin.
  2. Filtrelerden "Veri Kaynağı" seçeneğini `Sadece OBSERVED (Gerçek)` yapın.
- **Expected Result:** Üst bilgi kutusunda demo verilerinin doğrulanan saha kanıtı olmadığı açıkça yazar; `Sadece OBSERVED` filtresi seçildiğinde `DEMO` kayıtları analiz ve tablodan tamamen dışlanır.
- **Actual Result:** Sağ üst durum kutusunda `"Yalnızca Simülasyon Verisi (6 DEMO — Doğrulanmış Kanıt Değil)"` uyarısı görüldü; `Sadece OBSERVED` seçildiğinde tüm `DEMO` kayıtları filtre dışı bırakıldı.
- **Status:** PASS

### TC-10: Kayıt Silindikten Sonra Grafiklerin ve İstatistiklerin Güncellenmesi
- **Test ID:** TC-10
- **Requirement ID:** REQ-06, REQ-07
- **Preconditions:** Tabloda birden fazla kayıt listeleniyor ve grafikler çizilmiş durumda.
- **Test Steps:**
  1. Tablodaki herhangi bir satırın sağındaki "Sil" butonuna tıklayın.
- **Expected Result:** İlgili kayıt tablodan ve `LocalStorage`'dan silinir; KPI metrikleri, kat karşılaştırma kartları ve her iki grafik (`n` örneklem sayısı dahil) sayfa yenilenmeden anında güncellenir.
- **Actual Result:** Satırdaki "Sil" butonuna basıldığında kayıt `LocalStorage`'dan kaldırıldı; toplam gözlem sayısı (`n`), ortalama değerler ve her iki çubuk grafik sayfa yenilenmeden anında güncellendi.
- **Status:** PASS

---

## Kilo Bazlı Sınır Test Senaryoları (`REQ-09` — Iteration 2 / Weight Limits)

### WL-01: Kabin Kapasitesi Eşik Değerlerinin Hesaplanması
- **Test ID:** WL-01
- **Requirement ID:** REQ-09
- **Preconditions:** `AnalyticsService` yüklü (`1000 kg` standart kabin profili).
- **Test Steps:** `AnalyticsService.getWeightThresholds(1000)` çağrılır.
- **Expected Result:** `normalMaxKg: 600` (`%60`), `warningMaxKg: 850` (`%85`), `criticalMaxKg: 1000` (`%100`) döner.
- **Actual Result:** `600 / 850 / 1000 kg` olarak doğrulandı (`tests/test-runner.html`).
- **Status:** PASS

### WL-02: Kilo Sınır Bölgeleri Tam Sınır Geçişleri (`600 / 601 / 850 / 851 / 1000 / 1001 kg`)
- **Test ID:** WL-02
- **Requirement ID:** REQ-09
- **Preconditions:** Aktif kabin kapasitesi `1000 kg`.
- **Test Steps:** `evaluateWeightStatus(w, 1000)` fonksiyonu sırasıyla `600`, `601`, `850`, `851`, `1000`, `1001` değerleri için çalıştırılır.
- **Expected Result:** `600 → NORMAL`, `601 → WARNING`, `850 → WARNING`, `851 → CRITICAL`, `1000 → CRITICAL`, `1001 → OVERLOAD (tripsRequired: 2, excessKg: 1)`.
- **Actual Result:** Tüm sınır değer geçişleri beklenen durumlarla eşleşti.
- **Status:** PASS

### WL-03: Kabin Kapasite Profilinin Değiştirilmesi (`800 kg`)
- **Test ID:** WL-03
- **Requirement ID:** REQ-09
- **Preconditions:** `840 kg` ağırlığında bir gözlem mevcut.
- **Test Steps:** Kabin kapasite profili `1000 kg` yerine `800 kg` seçilir.
- **Expected Result:** `840 kg` yük `%105` doluluk ile `OVERLOAD` (`2` sefer) olarak yeniden sınıflandırılır.
- **Actual Result:** `statusKey: "OVERLOAD"`, `tripsRequired: 2`, `loadPercent: 105` olarak doğrulandı.
- **Status:** PASS

### WL-04: Başlangıç DEMO Veri Seti Kilo KPI Hesaplamaları
- **Test ID:** WL-04
- **Requirement ID:** REQ-04, REQ-09
- **Preconditions:** 6 başlangıç `DEMO` kaydı (`1380, 1080, 295, 1140, 840, 220 kg`) yüklü.
- **Test Steps:** `calculateSummaryStats(demoRecords, 1000)` çağrılır.
- **Expected Result:** `avgWeightKg: 825.8`, `maxWeightKg: 1380`, `overloadCount: 3`.
- **Actual Result:** Değerler birebir doğrulandı.
- **Status:** PASS

### WL-05: Ağırlık Alanı Olmadan Eklenen Eski Format Kayıtta Otomatik Hesaplama
- **Test ID:** WL-05
- **Requirement ID:** REQ-09
- **Preconditions:** `StorageService` aktif.
- **Test Steps:** `weightKg` alanı verilmeden `peopleCount: 12` ile `addObservation()` çağrılır.
- **Expected Result:** Geriye dönük uyumluluk gereği `12 × 75 = 900 kg` atanır.
- **Actual Result:** `weightKg === 900` olarak kaydedildi.
- **Status:** PASS

### WL-06: Boş Veri Setinde Kilo Metrikleri Sıfıra Bölme Koruması
- **Test ID:** WL-06
- **Requirement ID:** REQ-04, REQ-09
- **Preconditions:** `0` kayıt mevcut.
- **Test Steps:** `calculateSummaryStats([], 1000)` çağrılır.
- **Expected Result:** `avgWeightKg: 0`, `avgLoadPercent: 0`, `overloadCount: 0` ve `NaN` oluşmaz.
- **Actual Result:** Tüm değerler güvenli şekilde `0` döndü.
- **Status:** PASS

### WL-07: Kabin Kapasitesi Kalıcılığı ve Geçersiz Değer Koruması
- **Test ID:** WL-07
- **Requirement ID:** REQ-09
- **Preconditions:** `LocalStorage` aktif.
- **Test Steps:** `setCabinCapacity(800)` ve ardından geçersiz `setCabinCapacity(9999)` çağrılır.
- **Expected Result:** `800` saklanır; geçersiz değerde varsayılan `1000 kg` döner.
- **Actual Result:** `800` ve fallback `1000` doğrulandı.
- **Status:** PASS

### WL-08: Kat Bazlı Kilo Analitiği ve Aşım Sayacı
- **Test ID:** WL-08
- **Requirement ID:** REQ-05, REQ-09
- **Preconditions:** 6 başlangıç `DEMO` kaydı yüklü.
- **Test Steps:** `calculateFloorAnalytics(demoRecords, 1000)` çağrılır ve `0.` kat satırı incelenir.
- **Expected Result:** `0.` kat (`1380 kg` ve `1140 kg`) için `avgWeightKg: 1260` ve `overloadCount: 2` döner.
- **Actual Result:** `avgWeightKg === 1260` ve `overloadCount === 2` doğrulandı.
- **Status:** PASS

### WL-UI: Form Doğrulama ve Üst Sınır Kontrolü (`0–5000 kg`)
- **Test ID:** WL-UI
- **Requirement ID:** REQ-01, REQ-09
- **Preconditions:** `index.html` tarayıcıda açık.
- **Test Steps:** Kişi sayısına `10` girilerek ağırlığın `750 kg` otomatik dolması kontrol edilir; ardından `6000 kg` girilip form gönderilir.
- **Expected Result:** `6000 kg` reddedilir ve `"Geçersiz ağırlık: Tek gözlem için ağırlık üst sınırı 5000 kg'dır."` uyarısı gösterilir.
- **Actual Result:** Tarayıcı doğrulamasında otomatik `750 kg` hesaplandı ve `6000 kg` reddedildi.
- **Status:** PASS
