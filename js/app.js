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

  function getLoadStatusClass(statusKey) {
    switch (statusKey) {
      case "OVERLOAD":
        return "load-overload";
      case "CRITICAL":
        return "load-critical";
      case "WARNING":
        return "load-warning";
      default:
        return "load-normal";
    }
  }

  function getLoadBarColor(statusKey) {
    switch (statusKey) {
      case "OVERLOAD":
        return "#dc2626";
      case "CRITICAL":
        return "#ea580c";
      case "WARNING":
        return "#d97706";
      default:
        return "#16a34a";
    }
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
    weightPreviewBadge.className = `weight-preview ${getLoadStatusClass(status.statusKey)}`;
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

  // Girdi doğrulama (REQ-01)
  function validateInput() {
    if (!obsDate.value) return "Lütfen geçerli bir gözlem tarihi seçin.";
    if (!obsTime.value) return "Lütfen geçerli bir gözlem saati girin.";

    const floorRaw = obsFloor.value.trim();
    const floor = Number(floorRaw);
    if (floorRaw === "" || !Number.isInteger(floor) || floor < 0 || floor > 15) {
      return "Geçersiz kat numarası: Kampüs binası için 0 ile 15 arasında tam sayı girmelisiniz.";
    }

    const waitRaw = obsWaitTime.value.trim();
    const waitTime = Number(waitRaw);
    if (waitRaw === "" || !Number.isInteger(waitTime) || waitTime < 0) {
      return "Geçersiz bekleme süresi: Bekleme süresi 0 veya pozitif bir sayı olmalıdır.";
    }

    const peopleRaw = obsPeopleCount.value.trim();
    const peopleCount = Number(peopleRaw);
    if (peopleRaw === "" || !Number.isInteger(peopleCount) || peopleCount < 0) {
      return "Geçersiz kişi sayısı: Bekleyen kişi sayısı 0 veya pozitif tam sayı olmalıdır.";
    }

    const weightRaw = obsWeightKg.value.trim();
    const weightKg = Number(weightRaw);
    if (weightRaw === "" || !Number.isInteger(weightKg) || weightKg < 0) {
      return "Geçersiz ağırlık: Toplam yük 0 veya pozitif bir tam sayı (kg) olmalıdır.";
    }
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
    document.getElementById("kpiTotal").textContent = stats.count;
    document.getElementById("kpiBreakdown").textContent = `${stats.observedCount} OBSERVED / ${stats.demoCount} DEMO`;
    document.getElementById("kpiAvg").textContent = `${stats.avgWait} sn`;
    document.getElementById("kpiAvgMin").textContent = `(${(stats.avgWait / 60).toFixed(1)} dk)`;
    document.getElementById("kpiMin").textContent = `${stats.minWait} sn`;
    document.getElementById("kpiMax").textContent = `${stats.maxWait} sn`;

    document.getElementById("kpiAvgWeight").textContent = `${stats.avgWeightKg} kg`;
    document.getElementById("kpiAvgLoadPct").textContent = `Kapasite: %${stats.avgLoadPercent}`;
    document.getElementById("kpiMaxWeight").textContent = `${stats.maxWeightKg} kg`;
    const maxTrips = stats.maxWeightKg === 0 ? 0 : Math.ceil(stats.maxWeightKg / capacityKg);
    document.getElementById("kpiMaxTrips").textContent = `Gerekli sefer: ${maxTrips}`;
    document.getElementById("kpiOverloadCount").textContent = `${stats.overloadCount} / ${stats.count}`;
    document.getElementById("kpiOverloadSub").textContent = `Aktif sınır: ${capacityKg} kg`;

    const isFiltered =
      filterSource.value !== "ALL" ||
      filterDate.value !== "" ||
      filterFloor.value !== "ALL" ||
      filterLoadStatus.value !== "ALL" ||
      filterTimeFrom.value !== "" ||
      filterTimeTo.value !== "";

    document.getElementById("activeScopeLabel").textContent = isFiltered
      ? "Filtrelenmiş Görünüm"
      : "Tüm Kayıtlar";
  }

  // Grafikleri çiz (REQ-06, REQ-09)
  function renderCharts(filteredRecords, capacityKg) {
    const floorAnalytics = AnalyticsService.calculateFloorAnalytics(filteredRecords, capacityKg);
    const floorData = floorAnalytics.perFloor;
    const thresholds = floorAnalytics.thresholds;
    const hourlyData = AnalyticsService.calculateHourlyAnalytics(filteredRecords);
    const hasDemo = filteredRecords.some((r) => r.sourceType === "DEMO");

    document.getElementById("floorChartMeta").textContent = `n = ${filteredRecords.length}`;
    document.getElementById("hourChartMeta").textContent = `n = ${filteredRecords.length}`;
    document.getElementById("weightChartMeta").textContent = `n = ${filteredRecords.length} • Sınır: ${capacityKg} kg`;

    document.getElementById("chartDataDisclaimer").innerHTML = hasDemo
      ? `<strong>Uyarı:</strong> Grafiklerde <strong>DEMO (örnek)</strong> veriler yer almaktadır. Kesin saha kanıtı için filtrelerden "Sadece OBSERVED" seçiniz.`
      : `Grafikler yalnızca <strong>OBSERVED</strong> (veya boş) veri seti üzerinden üretilmiştir (n = ${filteredRecords.length}).`;

    ChartRenderer.drawBarChart(
      "floorChart",
      floorData.map((f) => ({
        label: `${f.floor}. Kat`,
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
        value: f.avgWeightKg,
        count: f.count,
        color: getLoadBarColor(f.weightStatus.statusKey)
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
      tbody.innerHTML = `<tr><td colspan="8" class="empty-row">Kat bazlı analiz için kayıt bulunamadı.</td></tr>`;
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

        const loadBadge = `<span class="badge-load ${getLoadStatusClass(row.weightStatus.statusKey)}">${row.avgWeightKg} kg (%${row.avgLoadPercent})</span>`;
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
      tbody.innerHTML = `<tr><td colspan="10" class="empty-row">Seçilen kriterlere uygun gözlem kaydı bulunamadı.</td></tr>`;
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
            <td><span class="badge-load ${getLoadStatusClass(wStatus.statusKey)}">${wStatus.statusLabel}${tripText}</span></td>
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
  [filterSource, filterDate, filterFloor, filterLoadStatus, filterTimeFrom, filterTimeTo].forEach((el) => {
    el.addEventListener("change", refreshDashboard);
  });

  resetFiltersBtn.addEventListener("click", () => {
    filterSource.value = "ALL";
    filterDate.value = "";
    filterFloor.value = "ALL";
    filterLoadStatus.value = "ALL";
    filterTimeFrom.value = "";
    filterTimeTo.value = "";
    refreshDashboard();
  });

  // İlk render
  refreshDashboard();
});
