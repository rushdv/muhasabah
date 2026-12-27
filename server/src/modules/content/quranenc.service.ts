import { getCache, setCache } from "./content.cache";

const QURANENC_BASE = "https://quranenc.com/api/v1";

export interface QuranTranslationOption {
  key: string;
  language: "bn" | "en";
  title: string;
  shortTitle: string;
  hasTafsir?: boolean;
}

export const QURAN_TRANSLATIONS: QuranTranslationOption[] = [
  {
    key: "bengali_zakaria",
    language: "bn",
    title: "Dr. Abu Bakr Muhammad Zakaria (Bengali + Tafsir)",
    shortTitle: "ড. আবু বকর যাকারিয়া (তাফসিরসহ)",
    hasTafsir: true,
  },
  {
    key: "bengali_rwwad",
    language: "bn",
    title: "Rowwad Translation Center (Bengali)",
    shortTitle: "রোওয়াদ সেন্টার (বাংলা)",
  },
  {
    key: "english_rwwad",
    language: "en",
    title: "Rowwad Translation Center (English)",
    shortTitle: "Rowwad Center (EN)",
  },
  {
    key: "english_saheeh",
    language: "en",
    title: "Saheeh International / Noor Center (English)",
    shortTitle: "Saheeh / Noor (EN)",
  },
];

const ALLOWED_KEYS = new Set(QURAN_TRANSLATIONS.map((t) => t.key));
const ATTRIBUTION = {
  name: "QuranEnc.com / IslamHouse.com",
  url: "https://quranenc.com",
};

function sanitizeText(raw: unknown): string {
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

export function resolveTranslationKey(requested?: string): string {
  if (requested && ALLOWED_KEYS.has(requested)) return requested;
  return "bengali_zakaria";
}

export async function getSurahFromQuranEnc(surahNumber: number, translationKey: string) {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    throw new Error("Surah number must be between 1 and 114");
  }
  const key = resolveTranslationKey(translationKey);
  const cacheKey = `quranenc:surah:${key}:${surahNumber}`;
  const cached = getCache<any>(cacheKey);
  if (cached) return cached;

  const url = `${QURANENC_BASE}/translation/sura/${key}/${surahNumber}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`QuranEnc API returned ${response.status}`);
  }
  const data: any = await response.json();
  const rawList = Array.isArray(data?.result) ? data.result : [];

  const verses = rawList.map((v: any) => ({
    id: v.id,
    surah: Number(v.sura),
    ayah: Number(v.aya),
    arabic: v.arabic_text || "",
    translation: sanitizeText(v.translation),
    footnotes: sanitizeText(v.footnotes),
  }));

  const payload = {
    surah: surahNumber,
    translation: key,
    verses,
    attribution: ATTRIBUTION,
  };
  setCache(cacheKey, payload, 1000 * 60 * 60 * 24); // 24h cache
  return payload;
}

export async function getAyahFromQuranEnc(surahNumber: number, ayahNumber: number, translationKey: string) {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    throw new Error("Surah number must be between 1 and 114");
  }
  if (!Number.isInteger(ayahNumber) || ayahNumber < 1) {
    throw new Error("Ayah number must be a positive integer");
  }
  const key = resolveTranslationKey(translationKey);
  const cacheKey = `quranenc:ayah:${key}:${surahNumber}:${ayahNumber}`;
  const cached = getCache<any>(cacheKey);
  if (cached) return cached;

  const url = `${QURANENC_BASE}/translation/aya/${key}/${surahNumber}/${ayahNumber}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`QuranEnc API returned ${response.status}`);
  }
  const data: any = await response.json();
  const v = data?.result;
  if (!v) {
    throw new Error("Ayah not found");
  }

  const payload = {
    id: v.id,
    surah: Number(v.sura),
    ayah: Number(v.aya),
    arabic: v.arabic_text || "",
    translation: sanitizeText(v.translation),
    footnotes: sanitizeText(v.footnotes),
    translationKey: key,
    attribution: ATTRIBUTION,
  };
  setCache(cacheKey, payload, 1000 * 60 * 60 * 24);
  return payload;
}
