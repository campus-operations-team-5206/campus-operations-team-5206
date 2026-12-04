/**
 * app.js
 * Kullanıcı etkileşimleri, girdi doğrulama, filtreleme ve arayüz senkronizasyonu.
 */

document.addEventListener("DOMContentLoaded", () => {
  // DOM Referansları
  const form = document.getElementById("observationForm");
  const formError = document.getElementById("formError");
  const obsDate = document.getElementById("obsDate");
  const obsTime = document.getElementById("obsTime");
  const obsFloor = document.getElementById("obsFloor");
  const obsWaitTime = document.getElementById("obsWaitTime");
  const obsPeopleCount = document.getElementById("obsPeopleCount");
  const obsWeightKg = document.getElementById("obsWeightKg");
  const weightPreviewBadge = document.getElementById("weightPreviewBadge");
  const obsSourceType = document.getElementById("obsSourceType");
  const obsNote = document.getElementById("obsNote");

  const cabinCapacitySelect = document.getElementById("cabinCapacitySelect");
  const weightLimitsGrid = document.getElementById("weightLimitsGrid");

  const loadDemoBtn = document.getElementById("loadDemoBtn");
  const clearDemoBtn = document.getElementById("clearDemoBtn");

  // Filtre referansları
  const filterSource = document.getElementById("filterSource");
  const filterDate = document.getElementById("filterDate");
  const filterFloor = document.getElementById("filterFloor");
  const filterLoadStatus = document.getElementById("filterLoadStatus");
  const filterTimeFrom = document.getElementById("filterTimeFrom");
  const filterTimeTo = document.getElementById("filterTimeTo");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");

  // Sık erişilen KPI ve grafik DOM referansları
  const kpiEls = {
    total: document.getElementById("kpiTotal"),
    breakdown: document.getElementById("kpiBreakdown"),
    avg: document.getElementById("kpiAvg"),
    avgMin: document.getElementById("kpiAvgMin"),
    min: document.getElementById("kpiMin"),
    max: document.getElementById("kpiMax"),
    avgWeight: document.getElementById("kpiAvgWeight"),
    avgLoadPct: document.getElementById("kpiAvgLoadPct"),
    maxWeight: document.getElementById("kpiMaxWeight"),
    maxTrips: document.getElementById("kpiMaxTrips"),
    overloadCount: document.getElementById("kpiOverloadCount"),
    overloadSub: document.getElementById("kpiOverloadSub"),
    activeScopeLabel: document.getElementById("activeScopeLabel")
  };

  const chartEls = {
    floorMeta: document.getElementById("floorChartMeta"),
    hourMeta: document.getElementById("hourChartMeta"),
    weightMeta: document.getElementById("weightChartMeta"),
    disclaimer: document.getElementById("chartDataDisclaimer")
  };

  const FILTER_DEFAULTS = [
    { el: filterSource, defaultValue: "ALL" },
    { el: filterDate, defaultValue: "" },
    { el: filterFloor, defaultValue: "ALL" },
    { el: filterLoadStatus, defaultValue: "ALL" },
    { el: filterTimeFrom, defaultValue: "" },
    { el: filterTimeTo, defaultValue: "" }
  ];

  // Yük durumu görsel eşleme tablosu (tek merkezi harita)
  const LOAD_STATUS_UI = {
    NORMAL: { badgeClass: "load-normal", barColor: "#16a34a" },
    WARNING: { badgeClass: "load-warning", barColor: "#d97706" },
    CRITICAL: { badgeClass: "load-critical", barColor: "#ea580c" },
    OVERLOAD: { badgeClass: "load-overload", barColor: "#dc2626" }
  };

  let isWeightManuallyEdited = false;

  // Kayıtlı kabin kilo sınırını yükle
  cabinCapacitySelect.value = String(StorageService.getCabinCapacity());

  // Kat filtresi seçeneklerini doldur (0 - 15)
  for (let f = 0; f <= 15; f++) {
    const opt = document.createElement("option");
    opt.value = String(f);
    opt.textContent = `${f}. Kat (${f % 2 === 0 ? "Çift" : "Tek"})`;
    filterFloor.appendChild(opt);
  }

  // Varsayılan tarih/saati bugüne ayarla
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split("T")[0];
  obsDate.value = localDate;
  obsTime.value = now.toTimeString().slice(0, 5);

  function getActiveCapacityKg() {
    return Number(cabinCapacitySelect.value) || AnalyticsService.DEFAULT_CABIN_CAPACITY_KG;
  }

  function getLoadStatusMeta(statusKey) {
    return LOAD_STATUS_UI[statusKey] || LOAD_STATUS_UI.NORMAL;
  }

  function renderEmptyRow(colspan, message) {
    return `<tr><td colspan="${colspan}" class="empty-row">${message}</td></tr>`;
  }

  function updateWeightPreview() {
    const raw = obsWeightKg.value.trim();
    if (raw === "") {
      weightPreviewBadge.classList.add("hidden");
      weightPreviewBadge.textContent = "";
      return;
    }
    const w = Number(raw);
    if (!Number.isFinite(w) || w < 0) {
      weightPreviewBadge.classList.add("hidden");
      return;
    }
    const status = AnalyticsService.evaluateWeightStatus(w, getActiveCapacityKg());
    weightPreviewBadge.className = `weight-preview ${getLoadStatusMeta(status.statusKey).badgeClass}`;
    const tripNote = status.statusKey === "OVERLOAD" ? ` • ${status.tripsRequired} sefer gerekir` : "";
    weightPreviewBadge.textContent = `${status.statusLabel} (%${status.loadPercent})${tripNote}`;
  }

  obsPeopleCount.addEventListener("input", () => {
    const raw = obsPeopleCount.value.trim();
    if (raw === "") {
      if (!isWeightManuallyEdited) {
        obsWeightKg.value = "";
        updateWeightPreview();
      }
      return;
    }
    const people = Number(raw);
    if (Number.isInteger(people) && people >= 0 && !isWeightManuallyEdited) {
      obsWeightKg.value = String(people * AnalyticsService.DEFAULT_PERSON_WEIGHT_KG);
      updateWeightPreview();
    }
  });

  obsWeightKg.addEventListener("input", () => {
    isWeightManuallyEdited = obsWeightKg.value.trim() !== "";
    updateWeightPreview();
  });

  function showFormError(msg) {
    formError.textContent = msg;
    formError.classList.remove("hidden");
  }

  function clearFormError() {
    formError.textContent = "";
    formError.classList.add("hidden");
  }

  function parseRequiredInt(inputEl, { min = 0, max = Infinity, errorMessage }) {
    const raw = inputEl.value.trim();
    const num = Number(raw);
    if (raw === "" || !Number.isInteger(num) || num < min || num > max) {
      return { value: null, error: errorMessage };
    }
    return { value: num, error: null };
  }

  // Girdi doğrulama (REQ-01, REQ-09)
  function validateInput() {
    if (!obsDate.value) return "Lütfen geçerli bir gözlem tarihi seçin.";
    if (!obsTime.value) return "Lütfen geçerli bir gözlem saati girin.";

    const floorParsed = parseRequiredInt(obsFloor, {
      min: 0,
      max: 15,
      errorMessage: "Geçersiz kat numarası: Kampüs binası için 0 ile 15 arasında tam sayı girmelisiniz."
    });
    if (floorParsed.error) return floorParsed.error;

    const waitParsed = parseRequiredInt(obsWaitTime, {
      min: 0,
      errorMessage: "Geçersiz bekleme süresi: Bekleme süresi 0 veya pozitif bir sayı olmalıdır."
    });
    if (waitParsed.error) return waitParsed.error;

    const peopleParsed = parseRequiredInt(obsPeopleCount, {
      min: 0,
      errorMessage: "Geçersiz kişi sayısı: Bekleyen kişi sayısı 0 veya pozitif tam sayı olmalıdır."
    });
    if (peopleParsed.error) return peopleParsed.error;

    const weightParsed = parseRequiredInt(obsWeightKg, {
      min: 0,
      errorMessage: "Geçersiz ağırlık: Toplam yük 0 veya pozitif bir tam sayı (kg) olmalıdır."
    });
    if (weightParsed.error) return weightParsed.error;

    const peopleCount = peopleParsed.value;
    const weightKg = weightParsed.value;

    if (weightKg > AnalyticsService.MAX_OBSERVATION_WEIGHT_KG) {
      return `Geçersiz ağırlık: Tek gözlem için ağırlık üst sınırı ${AnalyticsService.MAX_OBSERVATION_WEIGHT_KG} kg'dır.`;
    }
    if (peopleCount === 0 && weightKg > 0) {
      return "Tutarsız veri: Bekleyen kişi sayısı 0 iken toplam ağırlık 0 kg olmalıdır.";
    }
    if (peopleCount > 0 && weightKg === 0) {
      return "Tutarsız veri: Bekleyen kişi sayısı 0'dan büyükken toplam ağırlık 0 kg olamaz.";
    }
    if (peopleCount > 0) {
      const avgPerPerson = weightKg / peopleCount;
      if (
        avgPerPerson < AnalyticsService.MIN_WEIGHT_PER_PERSON_KG ||
        avgPerPerson > AnalyticsService.MAX_WEIGHT_PER_PERSON_KG
      ) {
        return `Tutarsız kilo sınırı: Kişi başı ortalama ağırlık ${AnalyticsService.MIN_WEIGHT_PER_PERSON_KG}–${AnalyticsService.MAX_WEIGHT_PER_PERSON_KG} kg aralığında olmalıdır (girilen: ${avgPerPerson.toFixed(1)} kg/kişi).`;
      }
    }

    return null;
  }

  // Aktif filtrelere göre kayıtları süz (REQ-03, REQ-09)
  function getFilteredRecords(allRecords, capacityKg) {
    return allRecords.filter((item) => {
      if (filterSource.value !== "ALL" && item.sourceType !== filterSource.value) {
        return false;
      }
      if (filterDate.value && item.date !== filterDate.value) {
        return false;
      }
      if (filterFloor.value !== "ALL" && item.floor !== Number(filterFloor.value)) {
        return false;
      }
      if (filterLoadStatus.value !== "ALL") {
        const w = AnalyticsService.resolveRecordWeight(item);
        const status = AnalyticsService.evaluateWeightStatus(w, capacityKg);
        if (status.statusKey !== filterLoadStatus.value) {
          return false;
        }
      }
      if (filterTimeFrom.value && item.time < filterTimeFrom.value) {
        return false;
      }
      if (filterTimeTo.value && item.time > filterTimeTo.value) {
        return false;
      }
      return true;
    });
  }

  // Aktif kabin kilo sınır bölgelerini çiz (REQ-09)
  function renderWeightLimitsPanel(capacityKg) {
    const t = AnalyticsService.getWeightThresholds(capacityKg);
    const zones = [
      {
        cls: "zone-normal",
        title: "Normal / Güvenli (≤ %60)",
        range: `0 – ${t.normalMaxKg} kg`,
        desc: "Tek seferde rahat biniş, ağırlık gecikmesi beklenmez."
      },
      {
        cls: "zone-warning",
        title: "Uyarı Bölgesi (%61 – %85)",
        range: `${t.normalMaxKg + 1} – ${t.warningMaxKg} kg`,
        desc: "Kabin yük sınırına yaklaşılıyor, yoğunluk artışı riski."
      },
      {
        cls: "zone-critical",
        title: "Kritik Sınır (%86 – %100)",
        range: `${t.warningMaxKg + 1} – ${t.criticalMaxKg} kg`,
        desc: "Azami taşıma kapasitesi sınırı; sensör alarm eşiği."
      },
      {
        cls: "zone-overload",
        title: "Kapasite Aşımı (> %100)",
        range: `> ${t.criticalMaxKg} kg`,
        desc: "Kilo sınırı aşıldı! Kabin hareket etmez, çoklu sefer gerekir."
      }
    ];

    weightLimitsGrid.innerHTML = zones
      .map(
        (z) => `
        <div class="limit-zone-card ${z.cls}">
          <div class="limit-zone-title">${z.title}</div>
          <div class="limit-zone-range">${z.range}</div>
          <div class="limit-zone-desc">${z.desc}</div>
        </div>
      `
      )
      .join("");
  }

  // Üst veri kaynağı durum kutusunu güncelle (REQ-08)
  function renderSourceHeader(allRecords) {
    const box = document.getElementById("sourceStatusBox");
    const observedCount = allRecords.filter((r) => r.sourceType === "OBSERVED").length;
    const demoCount = allRecords.filter((r) => r.sourceType === "DEMO").length;

    let statusText = "Henüz kayıt bulunmuyor.";
    if (observedCount > 0 && demoCount > 0) {
      statusText = `Karma Veri Seti (${observedCount} OBSERVED + ${demoCount} DEMO)`;
    } else if (observedCount > 0) {
      statusText = `Saha Gözlem Verisi (${observedCount} OBSERVED)`;
    } else if (demoCount > 0) {
      statusText = `Yalnızca Simülasyon Verisi (${demoCount} DEMO — Doğrulanmış Kanıt Değil)`;
    }

    box.innerHTML = `
      <div style="font-weight:700; color:#f8fafc; margin-bottom:2px;">Veri Kaynağı Durumu</div>
      <div style="color:#fde68a;">${statusText}</div>
    `;
  }

  // KPI kartlarını güncelle (REQ-04, REQ-09)
  function renderSummaryKPIs(filteredRecords, capacityKg) {
    const stats = AnalyticsService.calculateSummaryStats(filteredRecords, capacityKg);
    kpiEls.total.textContent = stats.count;
    kpiEls.breakdown.textContent = `${stats.observedCount} OBSERVED / ${stats.demoCount} DEMO`;
    kpiEls.avg.textContent = `${stats.avgWait} sn`;
    kpiEls.avgMin.textContent = `(${(stats.avgWait / 60).toFixed(1)} dk)`;
    kpiEls.min.textContent = `${stats.minWait} sn`;
    kpiEls.max.textContent = `${stats.maxWait} sn`;

    kpiEls.avgWeight.textContent = `${stats.avgWeightKg} kg`;
    kpiEls.avgLoadPct.textContent = `Kapasite: %${stats.avgLoadPercent}`;
    kpiEls.maxWeight.textContent = `${stats.maxWeightKg} kg`;
    const maxTrips = stats.maxWeightKg === 0 ? 0 : Math.ceil(stats.maxWeightKg / capacityKg);
    kpiEls.maxTrips.textContent = `Gerekli sefer: ${maxTrips}`;
    kpiEls.overloadCount.textContent = `${stats.overloadCount} / ${stats.count}`;
    kpiEls.overloadSub.textContent = `Aktif sınır: ${capacityKg} kg`;

    const isFiltered = FILTER_DEFAULTS.some(({ el, defaultValue }) => el.value !== defaultValue);
    kpiEls.activeScopeLabel.textContent = isFiltered ? "Filtrelenmiş Görünüm" : "Tüm Kayıtlar";
  }

  // Grafikleri çiz (REQ-06, REQ-09)
  function renderCharts(filteredRecords, capacityKg) {
    const floorAnalytics = AnalyticsService.calculateFloorAnalytics(filteredRecords, capacityKg);
    const floorData = floorAnalytics.perFloor;
    const thresholds = floorAnalytics.thresholds;
    const hourlyData = AnalyticsService.calculateHourlyAnalytics(filteredRecords);
    const hasDemo = filteredRecords.some((r) => r.sourceType === "DEMO");

    chartEls.floorMeta.textContent = `n = ${filteredRecords.length}`;
    chartEls.hourMeta.textContent = `n = ${filteredRecords.length}`;
    chartEls.weightMeta.textContent = `n = ${filteredRecords.length} • Sınır: ${capacityKg} kg`;

    chartEls.disclaimer.innerHTML = hasDemo
      ? `<strong>Uyarı:</strong> Grafiklerde <strong>DEMO (örnek)</strong> veriler yer almaktadır. Kesin saha kanıtı için filtrelerden "Sadece OBSERVED" seçiniz.`
      : `Grafikler yalnızca <strong>OBSERVED</strong> (veya boş) veri seti üzerinden üretilmiştir (n = ${filteredRecords.length}).`;

    ChartRenderer.drawBarChart(
      "floorChart",
      floorData.map((f) => ({
        label: `${f.floor}. Kat`,
        shortLabel: `${f.floor}.K`,
        value: f.avgWait,
        count: f.count,
        highlight: f.floor === 0 || f.floor === 2
      })),
      { barColor: "#2563eb", unit: "s" }
    );

    ChartRenderer.drawBarChart(
      "hourChart",
      hourlyData.map((h) => ({
        label: h.slot.slice(0, 5),
        value: h.avgWait,
        count: h.count,
        highlight: false
      })),
      { barColor: "#0d9488", unit: "s" }
    );

    ChartRenderer.drawBarChart(
      "weightChart",
      floorData.map((f) => ({
        label: `${f.floor}. Kat`,
        shortLabel: `${f.floor}.K`,
        value: f.avgWeightKg,
        count: f.count,
        color: getLoadStatusMeta(f.weightStatus.statusKey).barColor
      })),
      {
        barColor: "#16a34a",
        unit: " kg",
        limitLines: [
          {
            value: thresholds.warningMaxKg,
            color: "#d97706",
            label: `Uyarı Eşiği (${thresholds.warningMaxKg} kg)`
          },
          {
            value: thresholds.criticalMaxKg,
            color: "#dc2626",
            label: `Kabin Sınırı (${thresholds.criticalMaxKg} kg)`
          }
        ]
      }
    );
  }

  // Kat bazlı yoğunluk ve 0. & 2. kat karşılaştırması (REQ-05, REQ-09)
  function renderFloorComparison(filteredRecords, capacityKg) {
    const result = AnalyticsService.calculateFloorAnalytics(filteredRecords, capacityKg);
    const { floor0, floor2, others } = result.comparison;
    const minSample = result.minReliableSample;

    const compContainer = document.getElementById("floorComparisonCards");
    const cards = [
      { title: "0. Kat (Zemin — Çift Asansör)", data: floor0, highlight: true },
      { title: "2. Kat (Çift Asansör)", data: floor2, highlight: true },
      { title: "Diğer Tüm Katlar (1, 3–15)", data: others, highlight: false }
    ];

    compContainer.innerHTML = cards
      .map((c) => {
        const reliabilityNote =
          c.data.count === 0
            ? "Gözlem kaydı bulunmuyor."
            : c.data.count < minSample
            ? `Sınırlı veri (n=${c.data.count} < ${minSample}) — henüz kanıtlanmadı.`
            : `Yeterli örneklem (n=${c.data.count}).`;

        return `
          <div class="comp-card ${c.highlight ? "highlight" : ""}">
            <h4>${c.title}</h4>
            <div class="comp-metric">${c.data.avgWait} sn <span style="font-size:0.85rem; font-weight:400;">ort.</span></div>
            <div class="comp-note">Gözlem: <strong>${c.data.count}</strong> | Maks Süre: ${c.data.maxWait} sn</div>
            <div class="comp-note">Ort. Yük: <strong>${c.data.avgWeightKg} kg</strong> (%${c.data.avgLoadPercent}) | Aşım: <strong>${c.data.overloadCount}</strong></div>
            <div class="comp-note" style="margin-top:4px;">${reliabilityNote}</div>
          </div>
        `;
      })
      .join("");

    const tbody = document.getElementById("floorStatsBody");
    if (result.perFloor.length === 0) {
      tbody.innerHTML = renderEmptyRow(8, "Kat bazlı analiz için kayıt bulunamadı.");
      return;
    }

    tbody.innerHTML = result.perFloor
      .map((row) => {
        const floorLabel =
          row.floor === 0 || row.floor === 2
            ? `<strong>${row.floor}. Kat</strong> (Hipotez Katı)`
            : `${row.floor}. Kat`;

        const reliabilityBadge = row.isReliable
          ? `<span class="reliability-ok">Yeterli Örneklem (n ≥ ${minSample})</span>`
          : `<span class="reliability-low">Sınırlı Güvenilirlik (n = ${row.count} &lt; ${minSample})</span>`;

        const loadBadge = `<span class="badge-load ${getLoadStatusMeta(row.weightStatus.statusKey).badgeClass}">${row.avgWeightKg} kg (%${row.avgLoadPercent})</span>`;
        const overloadCell =
          row.overloadCount > 0
            ? `<span class="badge-load load-overload">${row.overloadCount} aşım</span>`
            : `<span class="badge-load load-normal">0 aşım</span>`;

        return `
          <tr>
            <td>${floorLabel}</td>
            <td>${row.elevatorGroup}</td>
            <td>${row.count}</td>
            <td><strong>${row.avgWait} sn</strong> (${(row.avgWait / 60).toFixed(1)} dk)</td>
            <td>${row.avgPeople} kişi</td>
            <td>${loadBadge}</td>
            <td>${overloadCell}</td>
            <td>${reliabilityBadge}</td>
          </tr>
        `;
      })
      .join("");
  }

  // Gözlem kayıtları tablosunu güncelle (REQ-02, REQ-07, REQ-09)
  function renderObservationsTable(filteredRecords, capacityKg) {
    const tbody = document.getElementById("observationsTableBody");
    document.getElementById("filteredCountBadge").textContent = `${filteredRecords.length} kayıt listeleniyor`;

    if (filteredRecords.length === 0) {
      tbody.innerHTML = renderEmptyRow(10, "Seçilen kriterlere uygun gözlem kaydı bulunamadı.");
      return;
    }

    tbody.innerHTML = filteredRecords
      .map((item) => {
        const badgeClass = item.sourceType === "OBSERVED" ? "badge-observed" : "badge-demo";
        const elevatorType = item.floor % 2 === 0 ? "Çift" : "Tek";
        const safeNote = item.note ? escapeHtml(item.note) : "-";
        const weightKg = AnalyticsService.resolveRecordWeight(item);
        const wStatus = AnalyticsService.evaluateWeightStatus(weightKg, capacityKg);
        const tripText = wStatus.statusKey === "OVERLOAD" ? ` (${wStatus.tripsRequired} sefer)` : "";

        return `
          <tr>
            <td>${escapeHtml(item.date)}</td>
            <td>${escapeHtml(item.time)}</td>
            <td><strong>${item.floor}. Kat</strong> (${elevatorType})</td>
            <td>${item.waitTime} sn</td>
            <td>${item.peopleCount}</td>
            <td><strong>${weightKg} kg</strong> <small class="hint">(%${wStatus.loadPercent})</small></td>
            <td><span class="badge-load ${getLoadStatusMeta(wStatus.statusKey).badgeClass}">${wStatus.statusLabel}${tripText}</span></td>
            <td><span class="badge-source ${badgeClass}">${item.sourceType}</span></td>
            <td>${safeNote}</td>
            <td>
              <button type="button" class="btn-delete-row" data-id="${item.id}">Sil</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  // Tüm Dashboard bileşenlerini yeniden çiz
  function refreshDashboard() {
    const capacityKg = getActiveCapacityKg();
    const allRecords = StorageService.getObservations();
    const filteredRecords = getFilteredRecords(allRecords, capacityKg);

    renderWeightLimitsPanel(capacityKg);
    renderSourceHeader(allRecords);
    renderSummaryKPIs(filteredRecords, capacityKg);
    renderCharts(filteredRecords, capacityKg);
    renderFloorComparison(filteredRecords, capacityKg);
    renderObservationsTable(filteredRecords, capacityKg);
  }

  // Form gönderimi
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearFormError();

    const errorMsg = validateInput();
    if (errorMsg) {
      showFormError(errorMsg);
      return;
    }

    StorageService.addObservation({
      date: obsDate.value,
      time: obsTime.value,
      floor: Number(obsFloor.value),
      waitTime: Number(obsWaitTime.value),
      peopleCount: Number(obsPeopleCount.value),
      weightKg: Number(obsWeightKg.value),
      sourceType: obsSourceType.value,
      note: obsNote.value.trim()
    });

    obsWaitTime.value = "";
    obsPeopleCount.value = "";
    obsWeightKg.value = "";
    obsNote.value = "";
    isWeightManuallyEdited = false;
    updateWeightPreview();
    refreshDashboard();
  });

  cabinCapacitySelect.addEventListener("change", () => {
    StorageService.setCabinCapacity(Number(cabinCapacitySelect.value));
    updateWeightPreview();
    refreshDashboard();
  });

  // Tekil kayıt silme (Event Delegation)
  document.getElementById("observationsTableBody").addEventListener("click", (e) => {
    if (e.target.classList.contains("btn-delete-row")) {
      const id = e.target.getAttribute("data-id");
      StorageService.deleteObservation(id);
      refreshDashboard();
    }
  });

  // Demo verileri toplu sil / geri yükle
  clearDemoBtn.addEventListener("click", () => {
    StorageService.clearDemoObservations();
    refreshDashboard();
  });

  loadDemoBtn.addEventListener("click", () => {
    StorageService.restoreDemoObservations();
    refreshDashboard();
  });

  // Filtre olay dinleyicileri
  FILTER_DEFAULTS.forEach(({ el }) => {
    el.addEventListener("change", refreshDashboard);
  });

  resetFiltersBtn.addEventListener("click", () => {
    FILTER_DEFAULTS.forEach(({ el, defaultValue }) => {
      el.value = defaultValue;
    });
    refreshDashboard();
  });

  // İlk render
  refreshDashboard();
});
