/**
 * analytics.js
 * Bekleme süresi istatistikleri, kilo bazlı asansör kapasite sınırları,
 * kat bazlı yoğunluk ve saat aralığı analizleri.
 * Sıfıra bölme hatalarına karşı korumalıdır (REQ-04, REQ-05, REQ-09).
 */

const AnalyticsService = (() => {
  const MIN_RELIABLE_SAMPLE = 5;

  // TS EN 81-20 referanslı kilo bazlı asansör sınırları (tek doğruluk kaynağı StorageService)
  const DEFAULT_PERSON_WEIGHT_KG =
    typeof StorageService !== "undefined" ? StorageService.DEFAULT_PERSON_WEIGHT_KG : 75;
  const DEFAULT_CABIN_CAPACITY_KG =
    typeof StorageService !== "undefined" ? StorageService.DEFAULT_CAPACITY_KG : 1000;
  const MAX_OBSERVATION_WEIGHT_KG = 5000;
  const MIN_WEIGHT_PER_PERSON_KG = 25;
  const MAX_WEIGHT_PER_PERSON_KG = 200;

  const WEIGHT_LIMIT_RATIOS = {
    NORMAL_MAX: 0.60,
    WARNING_MAX: 0.85,
    CRITICAL_MAX: 1.00
  };

  const CABIN_CAPACITY_PROFILES = [
    { capacityKg: 630, maxPersonsRef: 8, label: "630 kg (8 Kişi — Küçük Kabin)" },
    { capacityKg: 800, maxPersonsRef: 10, label: "800 kg (10 Kişi — Orta Kabin)" },
    { capacityKg: 1000, maxPersonsRef: 13, label: "1000 kg (13 Kişi — Standart Kampüs)" },
    { capacityKg: 1250, maxPersonsRef: 16, label: "1250 kg (16 Kişi — Büyük Kabin)" }
  ];

  // Esenyurt Üniversitesi kampüsündeki 4 asansörün fiziksel kuralı (README.md)
  function getElevatorGroupLabel(floor) {
    return floor % 2 === 0 ? "Çift Kat Asansörü (2 adet)" : "Tek Kat Asansörü (2 adet)";
  }

  function resolveRecordWeight(record) {
    if (record && typeof record.weightKg === "number" && Number.isFinite(record.weightKg) && record.weightKg >= 0) {
      return record.weightKg;
    }
    const people = record && typeof record.peopleCount === "number" && Number.isFinite(record.peopleCount) && record.peopleCount >= 0
      ? record.peopleCount
      : 0;
    return Math.round(people * DEFAULT_PERSON_WEIGHT_KG);
  }

  function getWeightThresholds(capacityKg = DEFAULT_CABIN_CAPACITY_KG) {
    const cap = typeof capacityKg === "number" && Number.isFinite(capacityKg) && capacityKg > 0
      ? capacityKg
      : DEFAULT_CABIN_CAPACITY_KG;

    return {
      capacityKg: cap,
      normalMaxKg: Math.round(cap * WEIGHT_LIMIT_RATIOS.NORMAL_MAX),
      warningMaxKg: Math.round(cap * WEIGHT_LIMIT_RATIOS.WARNING_MAX),
      criticalMaxKg: cap
    };
  }

  function evaluateWeightStatus(weightKg, capacityKg = DEFAULT_CABIN_CAPACITY_KG) {
    const thresholds = getWeightThresholds(capacityKg);
    const cap = thresholds.capacityKg;
    const w = typeof weightKg === "number" && Number.isFinite(weightKg) && weightKg >= 0 ? weightKg : 0;

    const loadPercent = Math.round((w / cap) * 1000) / 10;
    const tripsRequired = w === 0 ? 0 : Math.ceil(w / cap);
    const excessKg = Math.max(0, Math.round((w - cap) * 10) / 10);

    let statusKey = "NORMAL";
    let statusLabel = "Normal";
    if (w > thresholds.criticalMaxKg) {
      statusKey = "OVERLOAD";
      statusLabel = "Kapasite Aşımı";
    } else if (w > thresholds.warningMaxKg) {
      statusKey = "CRITICAL";
      statusLabel = "Kritik Sınır";
    } else if (w > thresholds.normalMaxKg) {
      statusKey = "WARNING";
      statusLabel = "Uyarı";
    }

    return {
      weightKg: w,
      capacityKg: cap,
      loadPercent,
      tripsRequired,
      excessKg,
      statusKey,
      statusLabel
    };
  }

  // Genel bekleme süresi ve kilo yük metrikleri (REQ-04, REQ-09)
  function calculateSummaryStats(records, capacityKg = DEFAULT_CABIN_CAPACITY_KG) {
    const count = records.length;
    const observedCount = records.filter((r) => r.sourceType === "OBSERVED").length;
    const demoCount = records.filter((r) => r.sourceType === "DEMO").length;
    const thresholds = getWeightThresholds(capacityKg);

    if (count === 0) {
      return {
        count: 0,
        observedCount: 0,
        demoCount: 0,
        avgWait: 0,
        minWait: 0,
        maxWait: 0,
        avgWeightKg: 0,
        minWeightKg: 0,
        maxWeightKg: 0,
        avgLoadPercent: 0,
        overloadCount: 0,
        criticalCount: 0
      };
    }

    let sumWait = 0;
    let minWait = records[0].waitTime;
    let maxWait = records[0].waitTime;

    const firstWeight = resolveRecordWeight(records[0]);
    let sumWeight = 0;
    let minWeight = firstWeight;
    let maxWeight = firstWeight;
    let overloadCount = 0;
    let criticalCount = 0;

    for (const r of records) {
      sumWait += r.waitTime;
      if (r.waitTime < minWait) minWait = r.waitTime;
      if (r.waitTime > maxWait) maxWait = r.waitTime;

      const w = resolveRecordWeight(r);
      sumWeight += w;
      if (w < minWeight) minWeight = w;
      if (w > maxWeight) maxWeight = w;
      if (w > thresholds.criticalMaxKg) {
        overloadCount += 1;
      } else if (w > thresholds.warningMaxKg) {
        criticalCount += 1;
      }
    }

    const avgWeightKg = Math.round((sumWeight / count) * 10) / 10;
    const avgLoadPercent = Math.round((avgWeightKg / thresholds.capacityKg) * 1000) / 10;

    return {
      count,
      observedCount,
      demoCount,
      avgWait: Math.round((sumWait / count) * 10) / 10,
      minWait,
      maxWait,
      avgWeightKg,
      minWeightKg: minWeight,
      maxWeightKg: maxWeight,
      avgLoadPercent,
      overloadCount,
      criticalCount
    };
  }

  // Kat bazlı yoğunluk, kilo yükü ve 0. & 2. kat karşılaştırması (REQ-05, REQ-09)
  function calculateFloorAnalytics(records, capacityKg = DEFAULT_CABIN_CAPACITY_KG) {
    const thresholds = getWeightThresholds(capacityKg);
    const map = new Map();

    for (const r of records) {
      if (!map.has(r.floor)) {
        map.set(r.floor, {
          floor: r.floor,
          count: 0,
          totalWait: 0,
          totalPeople: 0,
          totalWeight: 0,
          maxWeight: 0,
          overloadCount: 0
        });
      }
      const entry = map.get(r.floor);
      const w = resolveRecordWeight(r);
      entry.count += 1;
      entry.totalWait += r.waitTime;
      entry.totalPeople += r.peopleCount;
      entry.totalWeight += w;
      if (w > entry.maxWeight) entry.maxWeight = w;
      if (w > thresholds.criticalMaxKg) entry.overloadCount += 1;
    }

    const perFloor = Array.from(map.values())
      .map((item) => {
        const avgWeightKg = Math.round((item.totalWeight / item.count) * 10) / 10;
        const weightStatus = evaluateWeightStatus(avgWeightKg, thresholds.capacityKg);
        return {
          floor: item.floor,
          elevatorGroup: getElevatorGroupLabel(item.floor),
          count: item.count,
          avgWait: Math.round((item.totalWait / item.count) * 10) / 10,
          avgPeople: Math.round((item.totalPeople / item.count) * 10) / 10,
          avgWeightKg,
          maxWeightKg: item.maxWeight,
          avgLoadPercent: weightStatus.loadPercent,
          overloadCount: item.overloadCount,
          weightStatus,
          isReliable: item.count >= MIN_RELIABLE_SAMPLE
        };
      })
      .sort((a, b) => a.floor - b.floor);

    // 0. Kat vs 2. Kat vs Diğer Katlar karşılaştırması
    const floor0Records = records.filter((r) => r.floor === 0);
    const floor2Records = records.filter((r) => r.floor === 2);
    const otherRecords = records.filter((r) => r.floor !== 0 && r.floor !== 2);

    return {
      perFloor,
      comparison: {
        floor0: calculateSummaryStats(floor0Records, thresholds.capacityKg),
        floor2: calculateSummaryStats(floor2Records, thresholds.capacityKg),
        others: calculateSummaryStats(otherRecords, thresholds.capacityKg)
      },
      minReliableSample: MIN_RELIABLE_SAMPLE,
      thresholds
    };
  }

  // Saat aralığına göre gruplama (REQ-06 Grafik 2)
  function calculateHourlyAnalytics(records) {
    const hourMap = new Map();

    for (const r of records) {
      const hourPrefix = (r.time || "00:00").slice(0, 2);
      const slotLabel = `${hourPrefix}:00-${hourPrefix}:59`;

      if (!hourMap.has(slotLabel)) {
        hourMap.set(slotLabel, {
          slot: slotLabel,
          count: 0,
          totalWait: 0,
          totalWeight: 0
        });
      }
      const entry = hourMap.get(slotLabel);
      entry.count += 1;
      entry.totalWait += r.waitTime;
      entry.totalWeight += resolveRecordWeight(r);
    }

    return Array.from(hourMap.values())
      .map((item) => ({
        slot: item.slot,
        count: item.count,
        avgWait: Math.round((item.totalWait / item.count) * 10) / 10,
        avgWeightKg: Math.round((item.totalWeight / item.count) * 10) / 10
      }))
      .sort((a, b) => a.slot.localeCompare(b.slot));
  }

  return {
    getElevatorGroupLabel,
    resolveRecordWeight,
    getWeightThresholds,
    evaluateWeightStatus,
    calculateSummaryStats,
    calculateFloorAnalytics,
    calculateHourlyAnalytics,
    MIN_RELIABLE_SAMPLE,
    DEFAULT_PERSON_WEIGHT_KG,
    DEFAULT_CABIN_CAPACITY_KG,
    MAX_OBSERVATION_WEIGHT_KG,
    MIN_WEIGHT_PER_PERSON_KG,
    MAX_WEIGHT_PER_PERSON_KG,
    WEIGHT_LIMIT_RATIOS,
    CABIN_CAPACITY_PROFILES
  };
})();
