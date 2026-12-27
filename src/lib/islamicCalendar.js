const HIJRI_MONTHS_EN = [
  "Muharram", "Safar", "Rabi' al-Awwal", "Rabi' al-Thani",
  "Jumada al-Ula", "Jumada al-Thani", "Rajab", "Sha'ban",
  "Ramadan", "Shawwal", "Dhu al-Qi'dah", "Dhu al-Hijjah",
];

const HIJRI_MONTHS_BN = [
  "মুহাররম", "সফর", "রবিউল আউয়াল", "রবিউস সানি",
  "জমাদিউল আউয়াল", "জমাদিউস সানি", "রজব", "শাবান",
  "রমজান", "শাওয়াল", "জিলকদ", "জিলহজ",
];

export function formatLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function shiftDateKey(dateKey, deltaDays) {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return formatLocalDateKey(dt);
}

export function isFridayDateKey(dateKey) {
  return parseDateKey(dateKey).getDay() === 5;
}

export function getHijriDate(date = new Date(), dayOffset = 0) {
  const adjusted = new Date(date);
  adjusted.setDate(adjusted.getDate() + Number(dayOffset || 0));

  try {
    const formatter = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
    });
    const parts = formatter.formatToParts(adjusted);
    const day = Number(parts.find((p) => p.type === "day")?.value || 1);
    const month = Number(parts.find((p) => p.type === "month")?.value || 1);
    const year = Number((parts.find((p) => p.type === "year")?.value || "1447").replace(/[^\d]/g, ""));

    return {
      day,
      month,
      year,
      monthNameEn: HIJRI_MONTHS_EN[month - 1] || "",
      monthNameBn: HIJRI_MONTHS_BN[month - 1] || "",
      formattedEn: `${day} ${HIJRI_MONTHS_EN[month - 1] || ""} ${year} AH`,
      formattedBn: `${day} ${HIJRI_MONTHS_BN[month - 1] || ""} ${year} হিজরি`,
      isWhiteDay: day >= 13 && day <= 15,
      isRamadan: month === 9,
      isFriday: adjusted.getDay() === 5,
    };
  } catch {
    return {
      day: 1,
      month: 1,
      year: 1447,
      monthNameEn: "",
      monthNameBn: "",
      formattedEn: "",
      formattedBn: "",
      isWhiteDay: false,
      isRamadan: false,
      isFriday: adjusted.getDay() === 5,
    };
  }
}

export function formatGregorianLabel(dateKey, language = "en") {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString(language === "bn" ? "bn-BD" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
