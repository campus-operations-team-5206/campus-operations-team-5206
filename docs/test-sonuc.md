# Test Sonuç Raporu — Week 07 `FAIL` ve `NOT RUN` Maddelerinin Tarayıcı Doğrulaması

**Proje:** Campus Operations — Elevator Congestion Analytics MVP (Team 5206)  
**Takım:** Halil Erdem Gül, Abdurrahman Furkan Şıkoğlu  
**Kaynak Rapor:** `docs/test-execution-report-w07.md`  
**Test Tarihi:** 2026-12-04  
**Test Ortamı:** Yerel HTTP Sunucusu (`http://localhost:5206/index.html`) — Canlı Tarayıcı + `LocalStorage`  
**İlke:** *Working Software ≠ Verified Software* & *Bug Fixed ≠ Bug Verified*

---

## 1. Amaç ve Kapsam

`docs/test-execution-report-w07.md` dosyasında **ilk koşumda `FAIL → FIXED`** (tarayıcı yeniden testi bekleyen) ve **`NOT RUN`** (tarayıcı görsel doğrulaması bekleyen) olarak işaretlenen **4 test senaryosu** (`TC-12`, `TC-13`, `TC-21`, `TC-25`) güncel uygulama üzerinde canlı tarayıcıda fiilen çalıştırılmış ve gözlemlenen gerçek sonuçlar aşağıda kayıt altına alınmıştır.

---

## 2. Özet Sonuç Tablosu

| Test ID | İlgili Req | `w07` Raporundaki Durum | İlgili Hata / Ref | 2026-12-04 Tarayıcı Koşumu | Kısa Değerlendirme |
|---|---|---|---|---|---|
| **TC-12** | REQ-01 | `FAIL → FIXED` | `BUG-02` | **PASS** | Negatif, boş ve kesirli sayısal girdilerin (`12.5` dahil) tamamı tarayıcıda reddedildi. |
| **TC-13** | REQ-01 | `FAIL → FIXED` | `BUG-01` | **PASS** | `-1` ve `16` reddedildi; `0`, `13`, `14`, `15` katları kabul edilip tabloya eklendi. |
| **TC-25** | REQ-08 | `NOT RUN` | `EXEC-W07-25` | **PASS** | Karma veri setinde (`4 OBSERVED + 6 DEMO`) üst bilgi, KPI ve rozet ayrımı doğrulandı. |
| **TC-21** | REQ-06 | `NOT RUN` | `BUG-03` | **KISMI PASS / KÜÇÜK GÖRSEL BULGU** | Çubuk üstü değerler çakışmıyor ve filtreleme çalışıyor; ancak 13 katta `#floorChart` X ekseninde `13. Kat`–`15. Kat` etiketleri bitişiyor. |

---

## 3. Senaryo Bazlı Detaylı Test Sonuçları

### 3.1 `TC-12` — Negatif, Boş, Kesirli ve Geçersiz Sayısal Girdiler (`FAIL → FIXED` → **PASS**)

- **Ön Koşul:** Tabloda 6 adet başlangıç `DEMO` kaydı mevcut; tarih `2026-12-04`, saat `15:41`, kat `2`, kişi `4` (otomatik yük `300 kg`), kaynak `OBSERVED`.
- **Test Edilen Girdiler ve Gözlemlenen Gerçek Sonuçlar:**
  1. **Bekleme Süresi (`#obsWaitTime`) = `-5`:** Reddedildi (`#formError`: `"Geçersiz bekleme süresi: Bekleme süresi 0 veya pozitif bir sayı olmalıdır."`), tablo satır sayısı `6` kaldı.
  2. **Bekleme Süresi (`#obsWaitTime`) = `""` (boş):** Reddedildi (`#formError`: `"Geçersiz bekleme süresi: Bekleme süresi 0 veya pozitif bir sayı olmalıdır."`), tablo satır sayısı `6` kaldı.
  3. **Bekleme Süresi (`#obsWaitTime`) = `12.5` (önceki `BUG-02`):** Reddedildi (`#formError`: `"Geçersiz bekleme süresi: Bekleme süresi 0 veya pozitif bir sayı olmalıdır."`), tablo satır sayısı `6` kaldı.
  4. **Kişi Sayısı (`#obsPeopleCount`) = `-2` (`waitTime=120`):** Reddedildi (`#formError`: `"Geçersiz kişi sayısı: Bekleyen kişi sayısı 0 veya pozitif tam sayı olmalıdır."`), tablo satır sayısı `6` kaldı.
  5. **Kişi Sayısı (`#obsPeopleCount`) = `3.4` (`waitTime=120`, `weight=225`):** Reddedildi (`#formError`: `"Geçersiz kişi sayısı: Bekleyen kişi sayısı 0 veya pozitif tam sayı olmalıdır."`), tablo satır sayısı `6` kaldı.
  6. **Kat Numarası (`#obsFloor`) = `2.5` (`waitTime=120`, `people=4`, `weight=300`):** Reddedildi (`#formError`: `"Geçersiz kat numarası: Kampüs binası için 0 ile 15 arasında tam sayı girmelisiniz."`), tablo satır sayısı `6` kaldı.
- **Karar:** **PASS** — `BUG-02` düzeltmesinin tarayıcı arayüzünde de çalıştığı doğrulandı.

---

### 3.2 `TC-13` — Kat Sınır Değerleri `0–15` (`FAIL → FIXED` → **PASS**)

- **Ön Koşul:** `waitTime = 120`, `peopleCount = 4`, `weightKg = 300`, `sourceType = OBSERVED`.
- **Test Edilen Girdiler ve Gözlemlenen Gerçek Sonuçlar:**
  1. **Kat = `-1`:** Reddedildi (`#formError`: `"Geçersiz kat numarası: Kampüs binası için 0 ile 15 arasında tam sayı girmelisiniz."`), satır sayısı `6` kaldı.
  2. **Kat = `16`:** Reddedildi (`#formError`: `"Geçersiz kat numarası: Kampüs binası için 0 ile 15 arasında tam sayı girmelisiniz."`), satır sayısı `6` kaldı.
  3. **Kat = `0`:** Kabul edildi (`#formError` gizli), toplam kayıt `7` oldu.
  4. **Kat = `13`:** Kabul edildi (`#formError` gizli), toplam kayıt `8` oldu.
  5. **Kat = `14` (önceki `BUG-01`):** Kabul edildi (`#formError` gizli), toplam kayıt `9` oldu.
  6. **Kat = `15` (önceki `BUG-01`):** Kabul edildi (`#formError` gizli), toplam kayıt `10` (`4 OBSERVED + 6 DEMO`) oldu.
- **Karar:** **PASS** — `BUG-01` düzeltmesinin tarayıcı arayüzünde de çalıştığı doğrulandı.

---

### 3.3 `TC-25` — Tablo, Grafik ve KPI'larda `DEMO` / `OBSERVED` Ayrımı (`NOT RUN` → **PASS**)

- **Ön Koşul:** Sistemde karma veri seti mevcut (`4 OBSERVED` + `6 DEMO` = `10` kayıt).
- **Gözlemlenen Gerçek Sonuçlar:**
  - **Üst Durum Kutusu (`#sourceStatusBox`):** `"Veri Kaynağı Durumu — Karma Veri Seti (4 OBSERVED + 6 DEMO)"` metni doğrulandı.
  - **KPI Kartı (`#kpiBreakdown`):** `"4 OBSERVED / 6 DEMO"` dağılımı doğrulandı.
  - **Grafik Bilgilendirmesi (`#chartDataDisclaimer`):** `"Uyarı: Grafiklerde DEMO (örnek) veriler yer almaktadır. Kesin saha kanıtı için filtrelerden 'Sadece OBSERVED' seçiniz."` uyarısı doğrulandı.
  - **Gözlem Tablosu Rozetleri:** 4 `OBSERVED` satırı yeşil (`badge-observed`), 6 `DEMO` satırı sarı (`badge-demo`) rozet ile görsel olarak ayrışmış şekilde görüntülendi.
- **Karar:** **PASS** — Görsel ayrım tarayıcıda doğrulandı.

---

### 3.4 `TC-21` — 10+ Kat Verisiyle Grafik Tutarlılığı ve Etiket Okunabilirliği (`NOT RUN` → **KISMI PASS / KÜÇÜK GÖRSEL BULGU**)

- **Ön Koşul:** Mevcut 7 farklı kata ek olarak `1`, `3`, `4`, `6`, `7` ve `9.` katlar için 6 yeni `OBSERVED` kaydı eklendi (toplam `16` kayıt: `10 OBSERVED + 6 DEMO`, **13 farklı kat**: `0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 14, 15`).
- **Gözlemlenen Gerçek Sonuçlar:**
  - **Dinamik Güncelleme & Filtreleme:**
    - Filtresiz durumda: `#floorChartMeta = "n = 16"`, `#hourChartMeta = "n = 16"`, `#weightChartMeta = "n = 16 • Sınır: 1000 kg"`.
    - `#filterFloor = 14` seçildiğinde: Tablo `1` satıra, tüm grafik sayaçları `n = 1` değerine indi.
    - `#resetFiltersBtn` tıklandığında: Tablo `16` satıra ve grafikler `n = 16` durumuna geri döndü.
  - **Çubuk Üstü Değer Etiketleri (`BUG-03`):** `items.length > 8` kısaltması (`283.3s`, `325s`, `140s` vb.) sayesinde çubuk üstündeki değer etiketleri birbirinin üzerine binmedi.
  - **Tespit Edilen Görsel Bulgu (X Ekseni):** 13 farklı kat çizildiğinde, 2 sütunlu ızgara içindeki `#floorChart` (`520×260` genişlik) tuvalinin sağ tarafında iki basamaklı X ekseni kat etiketleri (`13. Kat`, `14. Kat`, `15. Kat`) yatayda birbirine bitişmektedir (`13. Kat14. Kat15. Kat`). Tam genişlikli `#weightChart` (`1060×260`) ve `#hourChart` (5 saat dilimi) grafiklerinde ise herhangi bir etiket sıkışması yoktur.
- **Karar:** **KISMI PASS / KÜÇÜK GÖRSEL BULGU** — `BUG-03` çubuk üstü etiket çakışmasını çözmüş ve filtreleme tam çalışmıştır; ancak 10+ katlı senaryoda `#floorChart` X ekseni kat etiketleri için iyileştirme gereklidir.

---

## 4. Koşum Sırasında Gözlemlenen Ek Teknik Bulgular (Hoca Geri Bildirimi İçin)

Canlı tarayıcı doğrulaması sırasında aşağıdaki iki küçük iyileştirme noktası tespit edilmiştir:

1. **`TC-21` — `#floorChart` X Ekseni Sıkışması (`js/charts.js` / `index.html`):**
   - `10+` farklı kat görüntülendiğinde `520px` genişlikteki `#floorChart` tuvalinin X ekseninde `"13. Kat"`, `"14. Kat"`, `"15. Kat"` metinleri bitişmektedir.
   - *Önerilen Aksiyon:* `items.length > 8` iken X ekseni etiketinin `"K13"` veya `"13"` şeklinde kısaltılması ya da `#floorChart` alanının `#weightChart` gibi tam genişliğe (`chart-box-wide`) alınması.
2. **Form Temizleme Sonrası Boş Önizleme Şeridi (`css/style.css`):**
   - Geçerli kayıt eklendikten sonra `#weightPreviewBadge` üzerine `.hidden` sınıfı eklense de `css/style.css` dosyasında `.weight-preview` (`display: inline-block`) kuralı `.hidden` (`display: none`) kuralının altında yer aldığı için ağırlık ipucu altında ince boş yeşil bir şerit görünmektedir.
   - *Önerilen Aksiyon:* `.hidden` sınıfının önceliğinin artırılması (ör. `display: none !important;` veya dosya sonuna taşınması).

---

## 5. Önceki Otomatik Test Paketi İle İlişki

- **Otomatik Birim / Sınır Testleri (`tests/test-runner.html` & `tests/mvp-tests.js` — 2026-12-02):** `TC-09`, `TC-07`, `TC-01`, `TC-05`, `TC-08` ve kilo sınır testleri `WL-01`..`WL-08` toplam **13 / 13 PASS (ALL PASS)** olarak doğrulanmıştır.
- Bu belge (`docs/test-sonuc.md`), hocanın geri bildirimi doğrultusunda `TC-21` X ekseni iyileştirmesi ve `css/style.css` `.hidden` düzeltmesi yapıldıktan sonra `docs/test-execution-report-w07.md` ve `docs/regression-testing-w07.md` tablolarının nihai güncellemesine temel oluşturacaktır.
