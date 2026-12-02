/**
 * tests/mvp-tests.js
 * Campus Operations — Elevator Congestion Analytics MVP (Team 5206)
 * Otomatik Birim ve Sınır Durum (Boundary) Test Paketi
 *
 * Çalıştırma:
 * 1) Tarayıcıda index.html açıkken Geliştirici Konsoluna (F12 -> Console) yapıştırarak
 * 2) veya terminalde `node tests/mvp-tests.js` komutuyla çalıştırılabilir.
 */

(function runMvpTestSuite() {
  // Node.js ortamı için bellek içi mock LocalStorage ve modül yükleme
  if (typeof window === "undefined") {
    global.localStorage = (() => {
      let store = {};
      return {
        getItem: (k) => (k in store ? store[k] : null),
        setItem: (k, v) => { store[k] = String(v); },
        removeItem: (k) => { delete store[k]; },
        clear: () => { store = {}; }
      };
    })();
  }

  const results = [];
  function assert(testId, description, condition) {
    results.push({
      testId,
      description,
      status: condition ? "PASS" : "FAIL"
    });
  }

  // Tarayıcı ortamında doğrudan yüklü servisleri test et
  if (typeof StorageService !== "undefined" && typeof AnalyticsService !== "undefined") {
    // Temiz başlangıç
    localStorage.clear();

    // TC-01 & TC-09: Başlangıç DEMO verisi yükleme ve kaynak ayrımı
    const initial = StorageService.getObservations();
    assert("TC-09", "Başlangıçta 6 adet DEMO kaydı yüklenmeli", initial.length === 6 && initial.every((r) => r.sourceType === "DEMO"));

    // TC-07: İstatistik hesaplama doğruluğu (6 DEMO kaydı)
    const stats = AnalyticsService.calculateSummaryStats(initial);
    assert("TC-07", "Başlangıç ortalama bekleme süresi 264.2 sn, min 95 sn, max 420 sn olmalı", stats.avgWait === 264.2 && stats.minWait === 95 && stats.maxWait === 420);

    // TC-01: Yeni OBSERVED kaydı ekleme
    const added = StorageService.addObservation({
      date: "2026-11-22",
      time: "09:00",
      floor: 2,
      waitTime: 300,
      peopleCount: 12,
      sourceType: "OBSERVED",
      note: "Otomatik test saha gözlemi"
    });
    const afterAdd = StorageService.getObservations();
    assert("TC-01", "Yeni OBSERVED kaydı eklenebilmeli ve toplam sayı 7 olmalı", afterAdd.length === 7 && afterAdd[0].id === added.id);

    // TC-05: Kat bazlı güvenilirlik kontrolü (n < 5 uyarısı)
    const onlyObs = afterAdd.filter((r) => r.sourceType === "OBSERVED");
    const floorReport = AnalyticsService.calculateFloorAnalytics(onlyObs);
    assert("TC-05", "Tek gözlemli (n=1) kat için isReliable false olmalı", floorReport.perFloor.length === 1 && floorReport.perFloor[0].isReliable === false);

    // TC-08 & TC-10: Tüm DEMO kayıtlarını ve test kaydını silme + sıfıra bölme koruması
    StorageService.clearDemoObservations();
    StorageService.deleteObservation(added.id);
    const emptyList = StorageService.getObservations();
    const emptyStats = AnalyticsService.calculateSummaryStats(emptyList);
    assert("TC-08", "Boş veri setinde sıfıra bölme hatası (NaN) oluşmamalı", emptyList.length === 0 && emptyStats.avgWait === 0 && !Number.isNaN(emptyStats.avgWait));

    // WL-01: 1000 kg kabin kapasitesi için eşik sınırları
    const t1000 = AnalyticsService.getWeightThresholds(1000);
    assert(
      "WL-01",
      "1000 kg kabin için eşikler 600 / 850 / 1000 kg olmalı",
      t1000.normalMaxKg === 600 && t1000.warningMaxKg === 850 && t1000.criticalMaxKg === 1000
    );

    // WL-02: Kilo sınır bölgeleri tam sınır değer geçişleri
    const s600 = AnalyticsService.evaluateWeightStatus(600, 1000);
    const s601 = AnalyticsService.evaluateWeightStatus(601, 1000);
    const s850 = AnalyticsService.evaluateWeightStatus(850, 1000);
    const s851 = AnalyticsService.evaluateWeightStatus(851, 1000);
    const s1000 = AnalyticsService.evaluateWeightStatus(1000, 1000);
    const s1001 = AnalyticsService.evaluateWeightStatus(1001, 1000);
    assert(
      "WL-02",
      "600/601/850/851/1000/1001 kg sınır geçişleri doğru sınıflandırılmalı",
      s600.statusKey === "NORMAL" &&
        s601.statusKey === "WARNING" &&
        s850.statusKey === "WARNING" &&
        s851.statusKey === "CRITICAL" &&
        s1000.statusKey === "CRITICAL" &&
        s1001.statusKey === "OVERLOAD" &&
        s1001.tripsRequired === 2 &&
        s1001.excessKg === 1
    );

    // WL-03: Kabin kapasite profili değiştiğinde (800 kg) durum yeniden hesaplanmalı
    const s840at800 = AnalyticsService.evaluateWeightStatus(840, 800);
    assert(
      "WL-03",
      "800 kg kabinde 840 kg OVERLOAD (2 sefer, %105) olmalı",
      s840at800.statusKey === "OVERLOAD" && s840at800.tripsRequired === 2 && s840at800.loadPercent === 105
    );

    // WL-04: DEMO veri seti kilo KPI hesaplamaları
    StorageService.restoreDemoObservations();
    const demoRecords = StorageService.getObservations();
    const demoWeightStats = AnalyticsService.calculateSummaryStats(demoRecords, 1000);
    assert(
      "WL-04",
      "6 DEMO kaydı için ort. 825.8 kg, maks. 1380 kg ve 3 aşım hesaplanmalı",
      demoWeightStats.avgWeightKg === 825.8 &&
        demoWeightStats.maxWeightKg === 1380 &&
        demoWeightStats.overloadCount === 3
    );

    // WL-05: weightKg verilmeden eklenen kayıtta kişi × 75 kg varsayımı
    const noWeightRecord = StorageService.addObservation({
      date: "2026-12-02",
      time: "11:00",
      floor: 4,
      waitTime: 140,
      peopleCount: 12,
      sourceType: "OBSERVED",
      note: "Kilo alanı olmadan geriye dönük uyumluluk testi"
    });
    assert(
      "WL-05",
      "weightKg verilmediğinde 12 kişi için otomatik 900 kg atanmalı",
      noWeightRecord.weightKg === 900
    );
    StorageService.deleteObservation(noWeightRecord.id);

    // WL-06: Boş veri setinde kilo metrikleri sıfıra bölme koruması
    assert(
      "WL-06",
      "Boş veri setinde avgWeightKg ve avgLoadPercent 0 olmalı (NaN olmamalı)",
      emptyStats.avgWeightKg === 0 &&
        emptyStats.avgLoadPercent === 0 &&
        emptyStats.overloadCount === 0 &&
        !Number.isNaN(emptyStats.avgWeightKg)
    );

    // WL-07: Kabin kapasitesi kaydetme ve geçersiz değerde varsayılana dönme
    StorageService.setCabinCapacity(800);
    const savedCap = StorageService.getCabinCapacity();
    StorageService.setCabinCapacity(9999);
    const fallbackCap = StorageService.getCabinCapacity();
    assert(
      "WL-07",
      "Geçerli kabin kapasitesi (800 kg) saklanmalı, geçersiz değerde 1000 kg dönmeli",
      savedCap === 800 && fallbackCap === 1000
    );

    // WL-08: Kat bazlı kilo analitiği ve aşım sayacı
    const floorWeightReport = AnalyticsService.calculateFloorAnalytics(demoRecords, 1000);
    const floor0Row = floorWeightReport.perFloor.find((f) => f.floor === 0);
    assert(
      "WL-08",
      "0. kat (1380 & 1140 kg) için ort. 1260 kg ve 2 kapasite aşımı hesaplanmalı",
      Boolean(floor0Row) && floor0Row.avgWeightKg === 1260 && floor0Row.overloadCount === 2
    );

    // DEMO verilerini geri yükle (kullanıcı arayüzü bozulmasın)
    StorageService.restoreDemoObservations();
  }

  console.table(results);
  const failed = results.filter((r) => r.status === "FAIL");
  if (failed.length === 0) {
    console.log("TÜM MVP TESTLERİ BAŞARIYLA GEÇTİ (ALL PASS).");
  } else {
    console.error("BAŞARISIZ TESTLER VAR:", failed);
  }

  if (typeof document !== "undefined") {
    const summaryEl = document.getElementById("testSummary");
    const listEl = document.getElementById("testResults");
    if (summaryEl && listEl) {
      const passCount = results.length - failed.length;
      summaryEl.textContent = `${passCount} / ${results.length} PASS — ${failed.length === 0 ? "ALL PASS" : failed.length + " FAIL"}`;
      summaryEl.className = failed.length === 0 ? "summary-pass" : "summary-fail";
      listEl.innerHTML = results
        .map(
          (r) =>
            `<tr><td><strong>${r.testId}</strong></td><td>${r.description}</td><td class="${r.status === "PASS" ? "status-pass" : "status-fail"}">${r.status}</td></tr>`
        )
        .join("");
    }
  }
})();
