# Refactoring Report — Campus Operations (Team 5206)

**Proje:** Campus Operations — Elevator Congestion Analytics MVP  
**Takım:** Halil Erdem Gül, Abdurrahman Furkan Şıkoğlu  
**Ders:** Yazılım Geliştirme Süreçleri  
**Refaktör Tarihi:** 2026-12-04  
**Referans İnceleme:** `docs/code-review.md` (`CR-01` – `CR-06`)  
**İlke:** *Dış davranışı bozmadan iç kaliteyi artır; her refaktörden sonra testleri yeniden koş.*

---

## 1. Uygulanan Refaktörler ve İyileştirmeler

### `REF-01` — CSS `.hidden` Özgüllük Düzeltmesi (`CR-01`)
- **Dosya:** `css/style.css`
- **Problem:** `.hidden { display: none; }` kuralı dosya içinde `.weight-preview { display: inline-block; }` kuralından önce yer aldığı için form temizlendikten sonra önizleme rozeti tam gizlenmiyordu.
- **Uygulanan Değişiklik:** `.hidden { display: none !important; }` olarak güncellendi.
- **Kazanım:** Gizleme yardımcı sınıfı tüm bileşenlerde sıralamadan bağımsız olarak garanti altına alındı.

---

### `REF-02` — Uyarlanabilir Canvas X Ekseni Etiketleri (`CR-02` / `TC-21`)
- **Dosyalar:** `js/charts.js` (`drawBarChart`), `js/app.js` (`renderCharts`)
- **Problem:** `10+` farklı kat görüntülendiğinde dar `#floorChart` (`520×260`) X ekseninde `"13. Kat"`, `"14. Kat"`, `"15. Kat"` etiketleri yatayda bitişiyordu.
- **Uygulanan Değişiklik:**
  - `app.js`: `floorChart` ve `weightChart` verilerine `shortLabel: "${f.floor}.K"` eklendi.
  - `charts.js`: `items.length > 8 && item.shortLabel` koşulunda kısa etiket ve `slotWidth < 44` durumunda `10px` yazı tipi kullanıldı.
- **Kazanım:** `13` farklı kat (`0.K`–`15.K`) çizildiğinde hem `#floorChart` hem `#weightChart` üzerinde sıfır etiket çakışması sağlandı.

---

### `REF-03` — Yinelenen Durum `switch` Bloklarının Sözlük Tablosuna Dönüştürülmesi (`CR-03`)
- **Dosya:** `js/app.js`
- **Teknik:** *Replace Conditional with Lookup Table*
- **Önce:** `getLoadStatusClass(statusKey)` ve `getLoadBarColor(statusKey)` fonksiyonları aynı 4 durumu iki ayrı `switch` yapısında tekrarlıyordu.
- **Sonra:** Tek merkezî `LOAD_STATUS_UI` haritası ve `getLoadStatusMeta(statusKey)` yardımcısı tanımlandı:
  ```js
  const LOAD_STATUS_UI = {
    NORMAL: { badgeClass: "load-normal", barColor: "#16a34a" },
    WARNING: { badgeClass: "load-warning", barColor: "#d97706" },
    CRITICAL: { badgeClass: "load-critical", barColor: "#ea580c" },
    OVERLOAD: { badgeClass: "load-overload", barColor: "#dc2626" }
  };
  ```
- **Kazanım:** Yeni bir durum eklenmesi gerektiğinde yalnızca tek tablo güncellenir; kod tekrarı ortadan kalktı.

---

### `REF-04` — Tam Sayı Girdi Doğrulamasının Yardımcı Fonksiyona Çıkarılması (`CR-04`)
- **Dosya:** `js/app.js` (`validateInput`)
- **Teknik:** *Extract Helper Function*
- **Önce:** `obsFloor`, `obsWaitTime`, `obsPeopleCount` ve `obsWeightKg` alanları için `trim()`, `Number()`, `!Number.isInteger()` ve alt/üst sınır kontrolleri 4 blokta tekrar ediyordu.
- **Sonra:** `parseRequiredInt(inputEl, { min, max, errorMessage })` yardımcısı çıkarılarak tüm alanlar bildirimsel hâle getirildi.
- **Kazanım:** `validateInput()` fonksiyonu daha kısa, okunabilir ve bakımı kolay hâle geldi; tüm hata mesajları birebir korundu.

---

### `REF-05` — Kapasite ve Kişi Ağırlığı Sabitleri İçin Tek Doğruluk Kaynağı (`CR-05`)
- **Dosyalar:** `js/storage.js`, `js/analytics.js`
- **Teknik:** *Single Source of Truth*
- **Önce:** `75` kg ve `1000` kg sabitleri hem `storage.js` hem `analytics.js` içinde ayrı ayrı tekrar ediyordu.
- **Sonra:** `StorageService` içinden `DEFAULT_PERSON_WEIGHT_KG`, `DEFAULT_CAPACITY_KG` ve `ALLOWED_CAPACITIES_KG` dışa açıldı; `AnalyticsService` bu sabitleri `typeof StorageService !== "undefined"` kontrolüyle doğrudan okur hâle getirildi (bağımsız modül yükleme güvenliği korunarak `75`/`1000` yedek değerleri saklandı).

---

### `REF-06` — DOM Referans Önbellekleme, Bildirimsel Filtre Sıfırlama ve Boş Satır Yardımcısı (`CR-06`)
- **Dosya:** `js/app.js`
- **Uygulanan Değişiklikler:**
  - KPI ve grafik meta öğeleri başlangıçta `kpiEls` ve `chartEls` nesnelerinde önbelleğe alındı.
  - Filtre kontrolleri `FILTER_DEFAULTS` dizisi altında toplanarak hem `isFiltered` tespiti hem de `resetFiltersBtn` olayı tek veri yapısından yönetildi.
  - Tablolardaki boş durum satırları için `renderEmptyRow(colspan, message)` yardımcısı çıkarıldı.

---

## 2. Refaktör Sonrası Doğrulama Kanıtları (2026-12-04)

Tüm refaktör ve düzeltmeler tamamlandıktan sonra yerel HTTP sunucusu (`http://localhost:5206`) üzerinden canlı tarayıcıda yeniden doğrulama yapılmıştır:

1. **Otomatik Birim ve Sınır Test Paketi (`tests/test-runner.html`):**
   - `TC-09`, `TC-07`, `TC-01`, `TC-05`, `TC-08` ve `WL-01`..`WL-08` olmak üzere **13 / 13 PASS — ALL PASS** (konsol hatası yok).
2. **`TC-21` Grafik Doğrulaması (`index.html`, 15 kayıt / 13 farklı kat):**
   - `#floorChart` ve `#weightChart` üzerinde tüm kat etiketleri (`0.K`..`9.K`, `13.K`, `14.K`, `15.K`) sıfır çakışma ile görüntülendi.
   - `#filterFloor = 14` filtresi ile tüm grafik sayaçları `n = 1` değerine indi, `Filtreleri Temizle` sonrası `n = 15` değerine eksiksiz döndü.
3. **`CR-01` Önizleme Rozeti Kontrolü (`index.html`):**
   - Kayıt eklendikten sonra `#weightPreviewBadge` öğesinin tamamen gizlendiği (`isVisible: false`, `boundingBox: null`) ve boş yeşil şeridin ortadan kalktığı doğrulandı.
