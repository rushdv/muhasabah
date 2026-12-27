import api from "./client";

const QURANENC_BASE = "https://quranenc.com/api/v1";
const HADEETHENC_BASE = "https://hadeethenc.com/api/v1";
const QURAN_ATTR = { name: "QuranEnc.com / IslamHouse.com", url: "https://quranenc.com" };
const HADITH_ATTR = { name: "HadeethEnc.com / IslamHouse.com", url: "https://hadeethenc.com" };

function sanitizeHtmlText(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

// Deeds & Daily Ledger
export const fetchDeeds = async () => (await api.get("/deeds")).data;
export const createDeed = async (payload) => (await api.post("/deeds", payload)).data;
export const updateDeed = async (id, payload) => (await api.patch(`/deeds/${id}`, payload)).data;
export const deleteDeed = async (id) => api.delete(`/deeds/${id}`);
export const fetchDayLedger = async (date) => (await api.get(`/deeds/day/${date}`)).data;
export const upsertDeedLog = async (payload) => (await api.put("/deeds/log", payload)).data;
export const upsertReflection = async (payload) => (await api.put("/deeds/reflection", payload)).data;

// Content Gateway (QuranEnc & HadeethEnc — backend first, direct public API fallback for APK/offline backend)
export const fetchQuranTranslations = async () => {
  try {
    return (await api.get("/content/quran/translations")).data;
  } catch {
    return {
      translations: [
        { key: "bengali_zakaria", language: "bn", title: "Dr. Abu Bakr Muhammad Zakaria (Bengali + Tafsir)", shortTitle: "ড. আবু বকর যাকারিয়া (তাফসিরসহ)", hasTafsir: true },
        { key: "bengali_rwwad", language: "bn", title: "Rowwad Translation Center (Bengali)", shortTitle: "রোওয়াদ সেন্টার (বাংলা)" },
        { key: "english_rwwad", language: "en", title: "Rowwad Translation Center (English)", shortTitle: "Rowwad Center (EN)" },
        { key: "english_saheeh", language: "en", title: "Saheeh International / Noor Center (English)", shortTitle: "Saheeh / Noor (EN)" },
      ],
      attribution: QURAN_ATTR,
    };
  }
};

export const fetchQuranSurah = async (surahNumber, translation) => {
  try {
    return (await api.get(`/content/quran/surah/${surahNumber}`, { params: { translation } })).data;
  } catch {
    const key = translation || "bengali_zakaria";
    const res = await fetch(`${QURANENC_BASE}/translation/sura/${key}/${surahNumber}`);
    if (!res.ok) throw new Error(`QuranEnc returned ${res.status}`);
    const data = await res.json();
    const verses = (Array.isArray(data?.result) ? data.result : []).map((v) => ({
      id: v.id,
      surah: Number(v.sura),
      ayah: Number(v.aya),
      arabic: v.arabic_text || "",
      translation: sanitizeHtmlText(v.translation),
      footnotes: sanitizeHtmlText(v.footnotes),
    }));
    return { surah: Number(surahNumber), translation: key, verses, attribution: QURAN_ATTR };
  }
};

export const fetchHadithCategories = async (lang) => {
  try {
    return (await api.get("/content/hadith/categories", { params: { lang } })).data;
  } catch {
    const safeLang = lang === "en" ? "en" : "bn";
    const res = await fetch(`${HADEETHENC_BASE}/categories/list/?language=${safeLang}`);
    if (!res.ok) throw new Error(`HadeethEnc returned ${res.status}`);
    const list = await res.json();
    const categories = (Array.isArray(list) ? list : [])
      .filter((c) => c.parent_id === null || c.parent_id === undefined)
      .map((c) => ({ id: String(c.id), title: c.title, count: Number(c.hadeeths_count) || 0 }));
    return { language: safeLang, categories, attribution: HADITH_ATTR };
  }
};

export const fetchHadithList = async (categoryId, lang, page = 1, perPage = 12) => {
  try {
    return (await api.get("/content/hadith/list", { params: { categoryId, lang, page, perPage } })).data;
  } catch {
    const safeLang = lang === "en" ? "en" : "bn";
    const res = await fetch(
      `${HADEETHENC_BASE}/hadeeths/list/?language=${safeLang}&category_id=${categoryId}&page=${page}&per_page=${perPage}`
    );
    if (!res.ok) throw new Error(`HadeethEnc list returned ${res.status}`);
    const data = await res.json();
    const items = (Array.isArray(data?.data) ? data.data : []).map((h) => ({
      id: String(h.id),
      title: h.title || "",
    }));
    return {
      language: safeLang,
      categoryId: String(categoryId),
      meta: data?.meta || { current_page: String(page), last_page: 1, total: items.length },
      items,
      attribution: HADITH_ATTR,
    };
  }
};

export const fetchHadithDetail = async (id, lang) => {
  try {
    return (await api.get(`/content/hadith/${id}`, { params: { lang } })).data;
  } catch {
    const safeLang = lang === "en" ? "en" : "bn";
    const res = await fetch(`${HADEETHENC_BASE}/hadeeths/one/?id=${id}&language=${safeLang}`);
    if (!res.ok) throw new Error(`HadeethEnc detail returned ${res.status}`);
    const h = await res.json();
    return {
      id: String(h.id || id),
      language: safeLang,
      title: h.title || "",
      hadeeth: h.hadeeth || "",
      hadeeth_ar: h.hadeeth_ar || "",
      attribution: h.attribution || "",
      grade: h.grade || "",
      explanation: h.explanation || "",
      hints: Array.isArray(h.hints) ? h.hints : [],
      source: HADITH_ATTR,
    };
  }
};

export const fetchDailyHadith = async (lang) => {
  try {
    return (await api.get("/content/hadith/daily", { params: { lang } })).data;
  } catch {
    const safeLang = lang === "en" ? "en" : "bn";
    const seed = Number(new Date().toISOString().slice(0, 10).replace(/-/g, ""));
    const cats = ["1", "3", "5", "6", "7"];
    const catId = cats[seed % cats.length];
    const list = await fetchHadithList(catId, safeLang, 1, 20);
    if (!list.items?.length) throw new Error("No hadiths available");
    const picked = list.items[seed % list.items.length];
    return fetchHadithDetail(picked.id, safeLang);
  }
};

// Quran Progress & Bookmarks (auth required)
export const fetchQuranProgress = async () => (await api.get("/content/progress")).data;
export const saveQuranProgress = async (payload) => (await api.put("/content/progress", payload)).data;
export const fetchSavedItems = async () => (await api.get("/content/saved")).data;
export const saveBookmarkItem = async (payload) => (await api.post("/content/saved", payload)).data;
export const deleteBookmarkItem = async (id) => api.delete(`/content/saved/${id}`);

// Insights & Qada (auth required)
export const fetchInsightsSummary = async (days = 90) =>
  (await api.get("/insights/summary", { params: { days } })).data;
export const fetchQadaLedger = async () => (await api.get("/insights/qada")).data;
export const updateQadaLedger = async (qada_type, count) =>
  (await api.put("/insights/qada", { qada_type, count })).data;

// Preferences (auth required)
export const fetchPreferences = async () => (await api.get("/preferences")).data;
export const savePreferences = async (payload) => (await api.put("/preferences", payload)).data;
