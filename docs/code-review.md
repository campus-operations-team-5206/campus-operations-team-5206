# Code Review Report — Campus Operations (Team 5206)

**Proje:** Campus Operations — Elevator Congestion Analytics MVP  
**Takım:** Halil Erdem Gül, Abdurrahman Furkan Şıkoğlu  
**Ders:** Yazılım Geliştirme Süreçleri  
**İnceleme Tarihi:** 2026-12-04  
**İncelenen Modüller:** `index.html`, `css/style.css`, `js/storage.js`, `js/analytics.js`, `js/charts.js`, `js/app.js`, `tests/mvp-tests.js`  
**Sonuç:** **Changes Requested → Refactored & Approved**

---

## 1. İnceleme Özeti ve Mimari Değerlendirme

Uygulama harici kütüphane veya derleme aracı gerektirmeyen temiz bir **Vanilla JS IIFE modül mimarisi** (`StorageService`, `AnalyticsService`, `ChartRenderer`, `app.js` DOM koordinatörü) kullanmaktadır. Veri kalıcılığı (`LocalStorage`), iş mantığı (`analytics.js`), görselleştirme (`charts.js`) ve kullanıcı arayüzü (`app.js`) birbirinden ayrılmıştır.

### Güçlü Yönler
1. **Güvenlik (XSS Koruması):** `js/app.js` içindeki `escapeHtml()` fonksiyonu, kullanıcı tarafından girilen serbest metin (`note`) ve tarih/saat alanlarını tabloya `innerHTML` ile yazmadan önce güvenli biçimde kaçırmaktadır.
2. **Sıfıra Bölme Koruması:** `AnalyticsService.calculateSummaryStats()` boş veri setinde (`count === 0`) erken dönüş yaparak `NaN` veya `Infinity` oluşumunu engellemektedir.
3. **Geriye Dönük Veri Uyumluluğu:** `AnalyticsService.resolveRecordWeight()` ve `StorageService.addObservation()`, daha önce `weightKg` alanı olmadan kaydedilmiş veriler için `peopleCount × 75 kg` varsayımını uygulayarak eski kayıtların bozulmasını önlemektedir.
4. **Kilo Bazlı Sınır Doğrulaması:** `validateInput()` yalnızca negatif/kesirli sayıları değil, fiziksel üst sınırı (`5000 kg`) ve kişi–kilo tutarlılığını (`25–200 kg/kişi`) da kontrol etmektedir.

---

## 2. Tespit Edilen Bulgular (Kusurlar ve Kod Kokuları)

| Bulgu ID | Tür | Önem | Dosya / Konum | Açıklama | Önerilen Aksiyon |
|---|---|---|---|---|---|
| **CR-01** | Kusur (CSS Cascade) | Orta | `css/style.css` (`.hidden` vs `.weight-preview`) | `.hidden` kuralı `.weight-preview` (`display: inline-block`) kuralından önce tanımlandığı ve aynı özgüllüğe (`0,1,0`) sahip olduğu için form gönderiminden sonra `#weightPreviewBadge` tamamen gizlenememekte, ipucu altında ince boş yeşil bir şerit kalmaktadır. | `.hidden` kuralını `display: none !important;` ile güçlendirmek. |
| **CR-02** | Kusur (Görsel / `TC-21`) | Orta | `js/charts.js` (`drawBarChart`) & `js/app.js` (`renderCharts`) | `items.length > 8` iken çubuk üstü değerler kısaltılmış olsa da X ekseni etiketleri (`"13. Kat"`, `"14. Kat"`, `"15. Kat"`) dar `520px` tuvalde yatayda birbirine bitişmektedir (`TC-21` bulgusu). | `shortLabel` (`"13.K"`) ve dar sütunlarda `10px` yazı tipi desteği eklemek. |
| **CR-03** | Kod Kokusu (Duplication) | Düşük | `js/app.js` (`getLoadStatusClass`, `getLoadBarColor`) | Aynı 4 durum anahtarı (`NORMAL`, `WARNING`, `CRITICAL`, `OVERLOAD`) iki ayrı `switch` bloğunda tekrar eşlenmektedir. | Tek bir `LOAD_STATUS_UI` sözlük tablosu (*Lookup Table*) ile birleştirmek. |
| **CR-04** | Kod Kokusu (Boilerplate) | Düşük | `js/app.js` (`validateInput`) | Kat, bekleme süresi, kişi sayısı ve ağırlık için `trim()`, `Number()`, `Number.isInteger()` ve sınır kontrolleri 4 kez tekrarlanmaktadır. | `parseRequiredInt()` yardımcı fonksiyonu çıkarılarak doğrulamayı sadeleştirmek. |
| **CR-05** | Kod Kokusu (Magic Constants) | Düşük | `js/storage.js` vs `js/analytics.js` | `75` (`DEFAULT_PERSON_WEIGHT_KG`) ve `1000` (`DEFAULT_CAPACITY_KG`) sabitleri her iki dosyada ayrı ayrı sabit kodlanmıştır; birinde değişirse diğerinde uyumsuzluk riski doğar. | `StorageService` üzerinden sabitleri dışa açıp `AnalyticsService` içinde güvenli referansla tek doğruluk kaynağı (*Single Source of Truth*) kurmak. |
| **CR-06** | Bakım / Performans | Düşük | `js/app.js` (`renderSummaryKPIs`, `renderCharts`, filtreler, tablolar) | Her `refreshDashboard()` çağrısında aynı 16 DOM düğümü `document.getElementById()` ile yeniden aranmakta; filtre sıfırlama ve boş satır HTML'i tekrarlanmaktadır. | Sık kullanılan DOM referanslarını başta önbelleğe almak (`kpiEls`, `chartEls`), `FILTER_DEFAULTS` ve `renderEmptyRow()` yardımcılarını tanımlamak. |

---

## 3. Güvenlik ve Sınır Durum Kontrol Listesi

- **Kullanıcı Girdisi Doğrulama:** Tarih, saat, kat (`0–15`), bekleme süresi (`>= 0` tam sayı), kişi sayısı (`>= 0` tam sayı) ve ağırlık (`0–5000 kg`, `25–200 kg/kişi`) kontrolleri doğrulandı.
- **Veri Kaynağı Bütünlüğü:** `DEMO` ve `OBSERVED` kayıtlarının karışık kullanımda dahi etiket, sayaç ve grafik uyarılarıyla ayrıştırıldığı doğrulandı.
- **Takip Aksiyonu:** Tespit edilen `CR-01`..`CR-06` bulgularının tamamı bir sonraki refaktör adımında giderilmiş ve sonuçlar `docs/refactoring.md` dosyasında belgelenmiştir.
