const HADITH_CDN_BASE = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1";

export const HADITH_BOOKS = [
  {
    key: "bukhari",
    nameBn: "সহীহ আল-বুখারী",
    nameEn: "Sahih al-Bukhari",
    nameAr: "صحيح البخاري",
    authorBn: "ইমাম মুহাম্মদ ইবনে ইসমাইল আল-বুখারী (রহ.)",
    authorEn: "Imam Muhammad al-Bukhari",
    approxHadiths: 7563,
    chaptersCount: 97,
  },
  {
    key: "muslim",
    nameBn: "সহীহ মুসলিম",
    nameEn: "Sahih Muslim",
    nameAr: "صحيح مسلم",
    authorBn: "ইমাম মুসলিম ইবনুল হাজ্জাজ (রহ.)",
    authorEn: "Imam Muslim ibn al-Hajjaj",
    approxHadiths: 7500,
    chaptersCount: 56,
  },
  {
    key: "abudawud",
    nameBn: "সুনান আবু দাউদ",
    nameEn: "Sunan Abi Dawud",
    nameAr: "سنن أبي داود",
    authorBn: "ইমাম আবু দাউদ আস-সিজিস্তানী (রহ.)",
    authorEn: "Imam Abu Dawud",
    approxHadiths: 5274,
    chaptersCount: 43,
  },
  {
    key: "tirmidhi",
    nameBn: "জামি' আত-তিরমিযী",
    nameEn: "Jami` at-Tirmidhi",
    nameAr: "جامع الترمذي",
    authorBn: "ইমাম আবু ঈসা আত-তিরমিযী (রহ.)",
    authorEn: "Imam at-Tirmidhi",
    approxHadiths: 3956,
    chaptersCount: 49,
  },
  {
    key: "nasai",
    nameBn: "সুনান আন-নাসাঈ",
    nameEn: "Sunan an-Nasa'i",
    nameAr: "سنن النسائي",
    authorBn: "ইমাম আহমদ ইবনে শুআইব আন-নাসাঈ (রহ.)",
    authorEn: "Imam an-Nasa'i",
    approxHadiths: 5758,
    chaptersCount: 51,
  },
  {
    key: "ibnmajah",
    nameBn: "সুনান ইবনে মাজাহ",
    nameEn: "Sunan Ibn Majah",
    nameAr: "سنن ابن ماجه",
    authorBn: "ইমাম ইবনে মাজাহ (রহ.)",
    authorEn: "Imam Ibn Majah",
    approxHadiths: 4341,
    chaptersCount: 37,
  },
];

let infoCache = null;

async function fetchInfo() {
  if (infoCache) return infoCache;
  const res = await fetch(`${HADITH_CDN_BASE}/info.json`);
  if (!res.ok) throw new Error(`Hadith info returned ${res.status}`);
  infoCache = await res.json();
  return infoCache;
}

export async function fetchBookSections(bookKey) {
  const info = await fetchInfo();
  const sectionsObj = info?.[bookKey]?.metadata?.sections || {};
  return Object.entries(sectionsObj)
    .filter(([num, title]) => Number(num) > 0 && String(title || "").trim().length > 0)
    .map(([num, title]) => ({
      number: Number(num),
      title: String(title).trim(),
    }))
    .sort((a, b) => a.number - b.number);
}

export async function fetchSectionHadiths(bookKey, sectionNumber, lang = "bn") {
  const editionPrefix = lang === "en" ? "eng" : "ben";
  const [trRes, arRes] = await Promise.all([
    fetch(`${HADITH_CDN_BASE}/editions/${editionPrefix}-${bookKey}/sections/${sectionNumber}.min.json`),
    fetch(`${HADITH_CDN_BASE}/editions/ara-${bookKey}/sections/${sectionNumber}.min.json`),
  ]);

  if (!trRes.ok) {
    throw new Error(`Hadith section returned ${trRes.status}`);
  }

  const trData = await trRes.json();
  const arData = arRes.ok ? await arRes.json() : { hadiths: [] };

  const arabicByNum = new Map();
  for (const h of arData?.hadiths || []) {
    arabicByNum.set(Number(h.hadithnumber), h.text || "");
  }

  const sectionName = trData?.metadata?.section?.[String(sectionNumber)] || `Chapter ${sectionNumber}`;
  const bookName = trData?.metadata?.name || bookKey;

  const hadiths = (trData?.hadiths || []).map((h) => ({
    hadithnumber: h.hadithnumber,
    arabicnumber: h.arabicnumber,
    text: String(h.text || "").trim(),
    arabic: String(arabicByNum.get(Number(h.hadithnumber)) || "").trim(),
    grades: Array.isArray(h.grades) ? h.grades : [],
    reference: h.reference || { book: sectionNumber, hadith: h.hadithnumber },
  }));

  return {
    bookKey,
    bookName,
    sectionNumber: Number(sectionNumber),
    sectionName,
    hadiths,
  };
}
