import api from "./client";
import { getLocalRamadanDay } from "../data/ramadanDays";
import { getSurahMeta } from "../data/surahs";
import { guestStore } from "../lib/guestStore";

const QURANENC_BASE = "https://quranenc.com/api/v1";

const INSPIRATIONAL_AYAHS = [
  [2, 183], [2, 185], [2, 186], [2, 152], [2, 153],
  [2, 255], [2, 286], [3, 103], [3, 159], [7, 56],
  [12, 87], [13, 28], [14, 7], [15, 9], [17, 24],
  [29, 45], [29, 69], [33, 21], [39, 53], [40, 60],
  [49, 13], [51, 56], [65, 2], [65, 3], [94, 5], [97, 1],
];

function cleanText(text) {
  if (typeof text !== "string") return "";
  return text
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>?/gm, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

async function fetchAyahFromQuranEnc(surah, ayah) {
  const meta = getSurahMeta(surah);
  let arabic = "";
  let meaning = "";
  let meaning_en = "";

  try {
    const [bnRes, enRes] = await Promise.all([
      fetch(`${QURANENC_BASE}/translation/aya/bengali_zakaria/${surah}/${ayah}`),
      fetch(`${QURANENC_BASE}/translation/aya/english_saheeh/${surah}/${ayah}`),
    ]);
    if (bnRes.ok) {
      const bnData = await bnRes.json();
      arabic = bnData?.result?.arabic_text || "";
      meaning = cleanText(bnData?.result?.translation || "");
    }
    if (enRes.ok) {
      const enData = await enRes.json();
      if (!arabic) arabic = enData?.result?.arabic_text || "";
      meaning_en = cleanText(enData?.result?.translation || "");
    }
  } catch {
    // offline fallback leaves empty string
  }

  return {
    surah,
    ayah,
    arabic,
    meaning,
    meaning_en,
    reference: `${surah}:${ayah}`,
    surah_name: meta.nameEn,
    surah_name_ar: meta.nameAr,
  };
}

export const getRamadanContent = async (day) => {
  try {
    const res = await api.get(`/day-content/${day}`);
    if (res.data?.names?.length) return res.data;
  } catch {
    // fallback to bundled 30-day data + QuranEnc
  }

  const local = getLocalRamadanDay(Number(day)) || getLocalRamadanDay(1);
  if (!local) return null;
  const ayat = await fetchAyahFromQuranEnc(local.ayat.surah, local.ayat.ayah);
  return {
    ...local,
    ayat: {
      ...local.ayat,
      ...ayat,
    },
  };
};

export const getRandomAyat = async () => {
  try {
    const res = await api.get("/day-content/random-ayat/get");
    if (res.data?.arabic) return res.data;
  } catch {
    // fallback directly to QuranEnc
  }
  const [surah, ayah] = INSPIRATIONAL_AYAHS[Math.floor(Math.random() * INSPIRATIONAL_AYAHS.length)];
  return fetchAyahFromQuranEnc(surah, ayah);
};

export const upsertRamadanReport = async (payload) => {
  // Always mirror locally so APK & offline users never lose progress
  const localSaved = guestStore.upsertRamadanReport(payload);
  try {
    const res = await api.post("/ramadan/report", payload);
    return res.data;
  } catch {
    return localSaved;
  }
};

export const getRamadanHistory = async () => {
  try {
    const res = await api.get("/ramadan/history");
    if (Array.isArray(res.data)) return res.data;
  } catch {
    // fallback to local store on 401 or offline
  }
  return guestStore.getRamadanReports();
};

export const getRamadanAnalytics = async () => {
  try {
    const res = await api.get("/ramadan/analytics");
    if (res.data) return res.data;
  } catch {
    // fallback to local analytics so Wrapped never errors out
  }
  return guestStore.computeRamadanAnalytics();
};
