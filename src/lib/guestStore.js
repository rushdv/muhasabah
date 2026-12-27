import { formatLocalDateKey } from "./islamicCalendar";

const KEYS = {
  deeds: "muhasabah_guest_deeds_v2",
  logs: "muhasabah_guest_logs_v2",
  reflections: "muhasabah_guest_reflections_v2",
  progress: "muhasabah_guest_progress_v2",
  saved: "muhasabah_guest_saved_v2",
  qada: "muhasabah_guest_qada_v2",
  prefs: "muhasabah_guest_prefs_v2",
  azkarCounts: "muhasabah_azkar_counts_v2",
  ramadan: "muhasabah_guest_ramadan_v2",
};

const DEFAULT_DEEDS = [
  { id: 1, slug: "fajr", title_en: "Fajr Prayer", title_bn: "ফজর সালাত", category: "prayers", unit: "tick", target_value: 1, schedule_rule: "daily", is_active: true, sort_order: 1 },
  { id: 2, slug: "dhuhr", title_en: "Dhuhr Prayer", title_bn: "যোহর সালাত", category: "prayers", unit: "tick", target_value: 1, schedule_rule: "daily", is_active: true, sort_order: 2 },
  { id: 3, slug: "asr", title_en: "Asr Prayer", title_bn: "আসর সালাত", category: "prayers", unit: "tick", target_value: 1, schedule_rule: "daily", is_active: true, sort_order: 3 },
  { id: 4, slug: "maghrib", title_en: "Maghrib Prayer", title_bn: "মাগরিব সালাত", category: "prayers", unit: "tick", target_value: 1, schedule_rule: "daily", is_active: true, sort_order: 4 },
  { id: 5, slug: "isha", title_en: "Isha Prayer", title_bn: "ইশা সালাত", category: "prayers", unit: "tick", target_value: 1, schedule_rule: "daily", is_active: true, sort_order: 5 },
  { id: 6, slug: "sunnah_rawatib", title_en: "Sunnah Rawatib", title_bn: "সুন্নাহ রাওয়াতিব (১২ রাকাত)", category: "sunnah", unit: "rakats", target_value: 12, schedule_rule: "daily", is_active: true, sort_order: 10 },
  { id: 7, slug: "witr_tahajjud", title_en: "Witr / Tahajjud", title_bn: "বিতর / তাহাজ্জুদ", category: "sunnah", unit: "tick", target_value: 1, schedule_rule: "daily", is_active: true, sort_order: 11 },
  { id: 8, slug: "duha", title_en: "Duha Prayer", title_bn: "সালাতুদ দুহা", category: "sunnah", unit: "rakats", target_value: 2, schedule_rule: "daily", is_active: true, sort_order: 12 },
  { id: 9, slug: "surah_kahf", title_en: "Surah Al-Kahf (Friday)", title_bn: "সূরা আল-কাহফ (জুমুআ)", category: "sunnah", unit: "tick", target_value: 1, schedule_rule: "friday", is_active: true, sort_order: 13 },
  { id: 10, slug: "morning_azkar", title_en: "Morning Azkar", title_bn: "সকালের আজকার", category: "tazkiyah", unit: "tick", target_value: 1, schedule_rule: "daily", is_active: true, sort_order: 20 },
  { id: 11, slug: "evening_azkar", title_en: "Evening Azkar", title_bn: "সন্ধ্যার আজকার", category: "tazkiyah", unit: "tick", target_value: 1, schedule_rule: "daily", is_active: true, sort_order: 21 },
  { id: 12, slug: "quran_reading", title_en: "Quran Reading & Reflection", title_bn: "কুরআন তিলাওয়াত ও তাদাব্বুর", category: "tazkiyah", unit: "minutes", target_value: 20, schedule_rule: "daily", is_active: true, sort_order: 22 },
  { id: 13, slug: "islamic_learning", title_en: "Islamic Learning", title_bn: "ইসলামিক জ্ঞান অর্জন", category: "tazkiyah", unit: "minutes", target_value: 20, schedule_rule: "daily", is_active: true, sort_order: 23 },
  { id: 14, slug: "exercise", title_en: "Physical Exercise", title_bn: "শরীরচর্চা / হাঁটা", category: "tazkiyah", unit: "minutes", target_value: 25, schedule_rule: "daily", is_active: true, sort_order: 24 },
  { id: 15, slug: "sadaqah_kindness", title_en: "Sadaqah / Act of Kindness", title_bn: "সাদাকাহ / ভালো কাজ", category: "tazkiyah", unit: "tick", target_value: 1, schedule_rule: "daily", is_active: true, sort_order: 25 },
];

export const DEFAULT_PREFS = {
  city_key: "dhaka",
  lat: 23.8103,
  lon: 90.4125,
  prayer_method: "karachi",
  hanafi_asr: true,
  hijri_offset: 0,
  excuse_active: false,
  show_ramadan_tab: true,
};

const DEFAULT_QADA = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0, fast: 0 };
const DEFAULT_PROGRESS = { current_surah: 1, current_ayah: 1, khatm_count: 0, daily_target_pages: 2, hifz_entries: [] };

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export const guestStore = {
  getDeeds() {
    const stored = readJson(KEYS.deeds, null);
    if (Array.isArray(stored) && stored.length > 0) return stored;
    writeJson(KEYS.deeds, DEFAULT_DEEDS);
    return DEFAULT_DEEDS;
  },

  createDeed(payload) {
    const deeds = this.getDeeds();
    const nextId = deeds.reduce((m, d) => Math.max(m, d.id || 0), 0) + 1;
    const deed = {
      id: nextId,
      slug: `custom_${Date.now()}`,
      title_en: (payload.title_en || payload.title_bn || "New Deed").trim(),
      title_bn: (payload.title_bn || payload.title_en || "নতুন আমল").trim(),
      category: payload.category || "custom",
      unit: payload.unit || "tick",
      target_value: Math.max(1, Number(payload.target_value) || 1),
      schedule_rule: payload.schedule_rule || "daily",
      is_active: true,
      sort_order: nextId + 20,
    };
    const next = [...deeds, deed];
    writeJson(KEYS.deeds, next);
    return deed;
  },

  updateDeed(id, payload) {
    const deeds = this.getDeeds().map((d) => (d.id === id ? { ...d, ...payload } : d));
    writeJson(KEYS.deeds, deeds);
    return deeds.find((d) => d.id === id) || null;
  },

  deleteDeed(id) {
    const deeds = this.getDeeds().filter((d) => d.id !== id);
    writeJson(KEYS.deeds, deeds);
  },

  getAllLogs() {
    return readJson(KEYS.logs, []);
  },

  getDayLedger(dateKey) {
    const deeds = this.getDeeds();
    const logs = this.getAllLogs().filter((l) => l.log_date === dateKey);
    const reflections = readJson(KEYS.reflections, {});
    return {
      date: dateKey,
      deeds,
      logs,
      reflection: reflections[dateKey] || null,
    };
  },

  upsertLog(payload) {
    const logs = this.getAllLogs();
    const idx = logs.findIndex((l) => l.deed_id === payload.deed_id && l.log_date === payload.log_date);
    const entry = {
      id: idx >= 0 ? logs[idx].id : Date.now(),
      deed_id: payload.deed_id,
      log_date: payload.log_date,
      status: payload.status || "open",
      value: Number(payload.value) || 0,
      note: payload.note || null,
      updated_at: new Date().toISOString(),
    };
    if (idx >= 0) logs[idx] = entry;
    else logs.push(entry);
    writeJson(KEYS.logs, logs);
    return entry;
  },

  upsertReflection(payload) {
    const reflections = readJson(KEYS.reflections, {});
    const entry = {
      log_date: payload.log_date,
      mood: payload.mood || "good",
      energy: Number(payload.energy) || 5,
      gratitude: payload.gratitude || "",
      istighfar: payload.istighfar || "",
      intention: payload.intention || "",
      updated_at: new Date().toISOString(),
    };
    reflections[payload.log_date] = entry;
    writeJson(KEYS.reflections, reflections);
    return entry;
  },

  getProgress() {
    return { ...DEFAULT_PROGRESS, ...readJson(KEYS.progress, {}) };
  },

  saveProgress(payload) {
    const next = { ...this.getProgress(), ...payload };
    writeJson(KEYS.progress, next);
    return next;
  },

  getSaved() {
    return readJson(KEYS.saved, []);
  },

  addSaved(item) {
    const saved = this.getSaved();
    const existingIdx = saved.findIndex(
      (s) => s.item_type === item.item_type && s.item_key === item.item_key
    );
    const record = { id: existingIdx >= 0 ? saved[existingIdx].id : Date.now(), ...item, created_at: new Date().toISOString() };
    if (existingIdx >= 0) saved[existingIdx] = record;
    else saved.unshift(record);
    writeJson(KEYS.saved, saved);
    return record;
  },

  deleteSaved(id) {
    const saved = this.getSaved().filter((s) => s.id !== id);
    writeJson(KEYS.saved, saved);
  },

  getQada() {
    return { ...DEFAULT_QADA, ...readJson(KEYS.qada, {}) };
  },

  setQada(qada_type, count) {
    const qada = this.getQada();
    qada[qada_type] = Math.max(0, Math.round(Number(count) || 0));
    writeJson(KEYS.qada, qada);
    return { qada_type, count: qada[qada_type] };
  },

  getPrefs() {
    return { ...DEFAULT_PREFS, ...readJson(KEYS.prefs, {}) };
  },

  savePrefs(payload) {
    const next = { ...this.getPrefs(), ...payload };
    writeJson(KEYS.prefs, next);
    try {
      window.dispatchEvent(new CustomEvent("muhasabah:prefs-updated", { detail: next }));
    } catch {
      // ignore
    }
    return next;
  },

  getAzkarCounts() {
    const today = formatLocalDateKey(new Date());
    const stored = readJson(KEYS.azkarCounts, { date: today, counts: {} });
    if (stored.date !== today) return {};
    return stored.counts || {};
  },

  setAzkarCount(id, count) {
    const today = formatLocalDateKey(new Date());
    const counts = this.getAzkarCounts();
    counts[id] = Math.max(0, count);
    writeJson(KEYS.azkarCounts, { date: today, counts });
    return counts;
  },

  getRamadanReports() {
    const stored = readJson(KEYS.ramadan, []);
    return Array.isArray(stored) ? stored : [];
  },

  upsertRamadanReport(payload) {
    const dayNum = Number(payload?.day_number) || 1;
    const reports = this.getRamadanReports();
    const entry = {
      ...payload,
      day_number: dayNum,
      updated_at: new Date().toISOString(),
    };
    const idx = reports.findIndex((r) => Number(r.day_number) === dayNum);
    if (idx >= 0) reports[idx] = { ...reports[idx], ...entry };
    else reports.push(entry);
    reports.sort((a, b) => Number(a.day_number) - Number(b.day_number));
    writeJson(KEYS.ramadan, reports);
    return entry;
  },

  computeRamadanAnalytics() {
    const reports = this.getRamadanReports();
    const totalDays = reports.length;
    if (totalDays === 0) {
      return {
        total_journey_days: 0,
        total_fasted_days: 0,
        prayer_completion_rate: 0,
        names_learned_count: 0,
        total_good_deeds: 0,
        quran_summary: "",
      };
    }

    const totalFasted = reports.filter((r) => r.is_fasting).length;
    const prayerFields = ["salah_fajr", "salah_dhuhr", "salah_asr", "salah_maghrib", "salah_isha"];
    const totalPrayersDone = reports.reduce(
      (sum, r) => sum + prayerFields.filter((f) => r[f]).length,
      0
    );
    const prayerRate = Math.round((totalPrayersDone / (totalDays * 5)) * 100);
    const namesLearned = reports.filter((r) => r.allahur_naam_shikkha).length * 3;
    const deedFields = [
      "taraweeh", "tahajjud", "duha", "tahiyatul_masjid", "tahiyatul_wudu",
      "sokal_er_zikr", "shondha_er_zikr", "had_sadaqah", "daily_task",
      "jamaat_salat", "istighfar_70", "quran_translation", "diner_ayat_shikkha",
      "diner_hadith_shikkha", "miswak", "calling_relative", "learning_new",
    ];
    const totalGoodDeeds = reports.reduce(
      (sum, r) => sum + deedFields.filter((f) => r[f]).length,
      0
    );
    const latestQuran = [...reports]
      .reverse()
      .find((r) => r.quran_progress || r.quran_para || r.quran_page);
    const quranSummary = latestQuran
      ? latestQuran.quran_progress ||
        `Para ${latestQuran.quran_para || "-"}, Page ${latestQuran.quran_page || "-"}`
      : "";

    return {
      total_journey_days: totalDays,
      total_fasted_days: totalFasted,
      prayer_completion_rate: prayerRate,
      names_learned_count: namesLearned,
      total_good_deeds: totalGoodDeeds,
      quran_summary: quranSummary,
    };
  },

  exportAll() {
    return {
      exportedAt: new Date().toISOString(),
      deeds: this.getDeeds(),
      logs: this.getAllLogs(),
      reflections: readJson(KEYS.reflections, {}),
      quranProgress: this.getProgress(),
      savedItems: this.getSaved(),
      qada: this.getQada(),
      preferences: this.getPrefs(),
    };
  },

  importAll(payload) {
    if (!payload || typeof payload !== "object") {
      throw new Error("Invalid backup file format");
    }
    if (Array.isArray(payload.deeds) && payload.deeds.length > 0) {
      writeJson(KEYS.deeds, payload.deeds);
    }
    if (Array.isArray(payload.logs)) {
      writeJson(KEYS.logs, payload.logs);
    }
    if (payload.reflections && typeof payload.reflections === "object" && !Array.isArray(payload.reflections)) {
      writeJson(KEYS.reflections, payload.reflections);
    }
    if (payload.quranProgress && typeof payload.quranProgress === "object") {
      writeJson(KEYS.progress, { ...DEFAULT_PROGRESS, ...payload.quranProgress });
    }
    if (Array.isArray(payload.savedItems)) {
      writeJson(KEYS.saved, payload.savedItems);
    }
    if (payload.qada && typeof payload.qada === "object") {
      writeJson(KEYS.qada, { ...DEFAULT_QADA, ...payload.qada });
    }
    if (payload.preferences && typeof payload.preferences === "object") {
      writeJson(KEYS.prefs, { ...DEFAULT_PREFS, ...payload.preferences });
    }
    return true;
  },
};

export function computeGuestInsights(days = 90) {
  const deeds = guestStore.getDeeds();
  const activeDeeds = deeds.filter((d) => d.is_active && d.schedule_rule === "daily");
  const deedMap = new Map(deeds.map((d) => [d.id, d]));
  const totalDaily = Math.max(1, activeDeeds.length);
  const logs = guestStore.getAllLogs();
  const reflectionsObj = readJson(KEYS.reflections, {});
  const recentReflections = Object.values(reflectionsObj)
    .sort((a, b) => (b.log_date || "").localeCompare(a.log_date || ""))
    .slice(0, 10);

  const logsByDate = new Map();
  for (const l of logs) {
    const arr = logsByDate.get(l.log_date) || [];
    arr.push(l);
    logsByDate.set(l.log_date, arr);
  }

  const endDate = new Date();
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - (days - 1));
  const last30 = new Date(endDate);
  last30.setDate(last30.getDate() - 29);
  const last30Key = formatLocalDateKey(last30);

  const categoryTotals = {
    prayers: { completed: 0, possible: 0 },
    sunnah: { completed: 0, possible: 0 },
    tazkiyah: { completed: 0, possible: 0 },
    custom: { completed: 0, possible: 0 },
  };
  for (const d of activeDeeds) {
    const cat = categoryTotals[d.category] ? d.category : "custom";
    categoryTotals[cat].possible += 30;
  }

  const heatmap = [];
  let totalActiveDays = 0;
  let totalCompletedLogs = 0;
  let salahCount = 0;
  let quranCount = 0;

  for (let i = 0; i < days; i++) {
    const cursor = new Date(startDate);
    cursor.setDate(startDate.getDate() + i);
    const dk = formatLocalDateKey(cursor);
    const dayLogs = logsByDate.get(dk) || [];
    let completed = 0;

    for (const l of dayLogs) {
      if (l.status === "done" || l.status === "excused") {
        completed += 1;
        totalCompletedLogs += 1;
        const deed = deedMap.get(l.deed_id);
        if (deed) {
          if (deed.category === "prayers") salahCount += 1;
          if (deed.slug === "quran_reading") quranCount += 1;
          if (dk >= last30Key) {
            const cat = categoryTotals[deed.category] ? deed.category : "custom";
            categoryTotals[cat].completed += 1;
          }
        }
      } else if (l.status === "partial") {
        completed += 0.5;
      }
    }

    if (completed > 0) totalActiveDays += 1;
    heatmap.push({
      date: dk,
      completed: Math.round(completed * 10) / 10,
      total: totalDaily,
      pct: Math.min(100, Math.round((completed / totalDaily) * 100)),
    });
  }

  let longest = 0;
  let run = 0;
  for (const h of heatmap) {
    if (h.completed > 0) {
      run += 1;
      if (run > longest) longest = run;
    } else run = 0;
  }

  let current = 0;
  for (let i = heatmap.length - 1; i >= 0; i--) {
    if (heatmap[i].completed > 0) current += 1;
    else if (i === heatmap.length - 1) continue;
    else break;
  }

  const last30H = heatmap.slice(-30);
  const avg30Pct = last30H.length ? Math.round(last30H.reduce((s, d) => s + d.pct, 0) / last30H.length) : 0;

  return {
    days,
    heatmap,
    streak: { current, longest, totalActiveDays, avg30Pct },
    categoryBreakdown: Object.entries(categoryTotals).map(([category, st]) => ({
      category,
      completed: st.completed,
      total: st.possible,
      pct: st.possible > 0 ? Math.min(100, Math.round((st.completed / st.possible) * 100)) : 0,
    })),
    achievements: [
      { id: "first_step", title_en: "First Step", title_bn: "প্রথম পদক্ষেপ", desc_en: "Complete your first deed log", desc_bn: "প্রথম আমল সম্পন্ন করুন", progress: Math.min(1, totalCompletedLogs), target: 1, unlocked: totalCompletedLogs >= 1 },
      { id: "streak_7", title_en: "7-Day Consistency", title_bn: "৭ দিনের ধারাবাহিকতা", desc_en: "Stay active for 7 consecutive days", desc_bn: "টানা ৭ দিন সক্রিয় থাকুন", progress: Math.min(7, longest), target: 7, unlocked: longest >= 7 },
      { id: "streak_30", title_en: "30-Day Steadfast", title_bn: "৩০ দিনের ইস্তিকামাত", desc_en: "Reach a 30-day streak", desc_bn: "টানা ৩০ দিনের স্ট্রিক অর্জন করুন", progress: Math.min(30, longest), target: 30, unlocked: longest >= 30 },
      { id: "salah_guardian", title_en: "Salah Guardian", title_bn: "সালাত রক্ষাকারী", desc_en: "Log 25 obligatory prayers", desc_bn: "২৫ ওয়াক্ত ফরজ সালাত লগ করুন", progress: Math.min(25, salahCount), target: 25, unlocked: salahCount >= 25 },
      { id: "quran_companion", title_en: "Quran Companion", title_bn: "কুরআনের সাথী", desc_en: "Complete 10 Quran sessions", desc_bn: "১০ দিন কুরআন তিলাওয়াত করুন", progress: Math.min(10, quranCount), target: 10, unlocked: quranCount >= 10 },
      { id: "nightly_reflector", title_en: "Nightly Muhasaba", title_bn: "রাতের মুহাসাবাহ", desc_en: "Write 5 nightly reflections", desc_bn: "৫টি রাতের মুহাসাবাহ লিখুন", progress: Math.min(5, recentReflections.length), target: 5, unlocked: recentReflections.length >= 5 },
    ],
    recentReflections,
  };
}
