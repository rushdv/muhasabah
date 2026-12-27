import { getCache, setCache } from "./content.cache";

const HADEETHENC_BASE = "https://hadeethenc.com/api/v1";

const ATTRIBUTION = {
  name: "HadeethEnc.com / IslamHouse.com",
  url: "https://hadeethenc.com",
};

function normalizeLang(lang?: string): "bn" | "en" {
  return lang === "en" ? "en" : "bn";
}

export async function getHadithCategories(langInput?: string) {
  const lang = normalizeLang(langInput);
  const cacheKey = `hadeethenc:categories:${lang}`;
  const cached = getCache<any>(cacheKey);
  if (cached) return cached;

  const url = `${HADEETHENC_BASE}/categories/list/?language=${lang}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HadeethEnc categories returned ${response.status}`);
  }
  const list: any = await response.json();
  const categories = Array.isArray(list)
    ? list
        .filter((c: any) => c.parent_id === null || c.parent_id === undefined)
        .map((c: any) => ({
          id: String(c.id),
          title: c.title,
          count: Number(c.hadeeths_count) || 0,
        }))
    : [];

  const payload = {
    language: lang,
    categories,
    attribution: ATTRIBUTION,
  };
  setCache(cacheKey, payload, 1000 * 60 * 60 * 24);
  return payload;
}

export async function getHadithList(
  categoryId: string,
  langInput?: string,
  page: number = 1,
  perPage: number = 12
) {
  const lang = normalizeLang(langInput);
  const safeCat = /^\d+$/.test(categoryId) ? categoryId : "1";
  const safePage = Math.max(1, Math.min(200, Math.floor(Number(page) || 1)));
  const safePerPage = Math.max(1, Math.min(30, Math.floor(Number(perPage) || 12)));

  const cacheKey = `hadeethenc:list:${lang}:${safeCat}:${safePage}:${safePerPage}`;
  const cached = getCache<any>(cacheKey);
  if (cached) return cached;

  const url = `${HADEETHENC_BASE}/hadeeths/list/?language=${lang}&category_id=${safeCat}&page=${safePage}&per_page=${safePerPage}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HadeethEnc list returned ${response.status}`);
  }
  const data: any = await response.json();
  const items = Array.isArray(data?.data)
    ? data.data.map((h: any) => ({
        id: String(h.id),
        title: h.title || "",
      }))
    : [];

  const payload = {
    language: lang,
    categoryId: safeCat,
    meta: data?.meta || { current_page: String(safePage), last_page: 1, total: items.length },
    items,
    attribution: ATTRIBUTION,
  };
  setCache(cacheKey, payload, 1000 * 60 * 60 * 6);
  return payload;
}

export async function getHadithById(id: string, langInput?: string) {
  const lang = normalizeLang(langInput);
  const safeId = String(id).replace(/[^\d]/g, "");
  if (!safeId) {
    throw new Error("Invalid hadith id");
  }

  const cacheKey = `hadeethenc:one:${lang}:${safeId}`;
  const cached = getCache<any>(cacheKey);
  if (cached) return cached;

  const url = `${HADEETHENC_BASE}/hadeeths/one/?id=${safeId}&language=${lang}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HadeethEnc detail returned ${response.status}`);
  }
  const h: any = await response.json();
  const payload = {
    id: String(h.id || safeId),
    language: lang,
    title: h.title || "",
    hadeeth: h.hadeeth || "",
    hadeeth_ar: h.hadeeth_ar || "",
    attribution: h.attribution || "",
    grade: h.grade || "",
    explanation: h.explanation || "",
    hints: Array.isArray(h.hints) ? h.hints : [],
    source: ATTRIBUTION,
  };
  setCache(cacheKey, payload, 1000 * 60 * 60 * 24);
  return payload;
}

export async function getDailyHadith(langInput?: string) {
  const lang = normalizeLang(langInput);
  const today = new Date().toISOString().slice(0, 10);
  const cacheKey = `hadeethenc:daily:${lang}:${today}`;
  const cached = getCache<any>(cacheKey);
  if (cached) return cached;

  // Compute deterministic seed from YYYY-MM-DD
  const seed = Number(today.replace(/-/g, ""));
  const curatedCategories = ["1", "3", "5", "6", "7"];
  const chosenCat = curatedCategories[seed % curatedCategories.length];

  const listData = await getHadithList(chosenCat, lang, 1, 20);
  if (!listData.items || listData.items.length === 0) {
    // Fallback to category 1
    const fallback = await getHadithList("1", lang, 1, 10);
    if (!fallback.items.length) throw new Error("No hadiths available");
    const picked = fallback.items[seed % fallback.items.length];
    const detail = await getHadithById(picked.id, lang);
    setCache(cacheKey, detail, 1000 * 60 * 60 * 12);
    return detail;
  }

  const picked = listData.items[seed % listData.items.length];
  const detail = await getHadithById(picked.id, lang);
  setCache(cacheKey, detail, 1000 * 60 * 60 * 12);
  return detail;
}
