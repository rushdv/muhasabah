import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Qibla } from "adhan";

export const PRESET_CITIES = [
  { key: "dhaka", nameEn: "Dhaka, BD", nameBn: "ঢাকা", lat: 23.8103, lon: 90.4125 },
  { key: "chattogram", nameEn: "Chattogram, BD", nameBn: "চট্টগ্রাম", lat: 22.3569, lon: 91.7832 },
  { key: "sylhet", nameEn: "Sylhet, BD", nameBn: "সিলেট", lat: 24.8949, lon: 91.8687 },
  { key: "rajshahi", nameEn: "Rajshahi, BD", nameBn: "রাজশাহী", lat: 24.3745, lon: 88.6042 },
  { key: "khulna", nameEn: "Khulna, BD", nameBn: "খুলনা", lat: 22.8456, lon: 89.5403 },
  { key: "barishal", nameEn: "Barishal, BD", nameBn: "বরিশাল", lat: 22.701, lon: 90.3535 },
  { key: "rangpur", nameEn: "Rangpur, BD", nameBn: "রংপুর", lat: 25.7439, lon: 89.2752 },
  { key: "mymensingh", nameEn: "Mymensingh, BD", nameBn: "ময়মনসিংহ", lat: 24.7471, lon: 90.4203 },
  { key: "cumilla", nameEn: "Cumilla, BD", nameBn: "কুমিল্লা", lat: 23.4607, lon: 91.1809 },
  { key: "makkah", nameEn: "Makkah, SA", nameBn: "মক্কা", lat: 21.3891, lon: 39.8579 },
  { key: "madinah", nameEn: "Madinah, SA", nameBn: "মদিনা", lat: 24.5247, lon: 39.5692 },
  { key: "london", nameEn: "London, UK", nameBn: "লন্ডন", lat: 51.5072, lon: -0.1276 },
  { key: "new_york", nameEn: "New York, US", nameBn: "নিউ ইয়র্ক", lat: 40.7128, lon: -74.006 },
  { key: "toronto", nameEn: "Toronto, CA", nameBn: "টরন্টো", lat: 43.6532, lon: -79.3832 },
  { key: "kuala_lumpur", nameEn: "Kuala Lumpur, MY", nameBn: "কুয়ালালামপুর", lat: 3.139, lon: 101.6869 },
];

export const PRAYER_METHODS = [
  { key: "karachi", labelEn: "Karachi / Islamic Foundation BD", labelBn: "করাচি / ইসলামিক ফাউন্ডেশন বিডি" },
  { key: "mwl", labelEn: "Muslim World League", labelBn: "মুসলিম ওয়ার্ল্ড লিগ" },
  { key: "umm_al_qura", labelEn: "Umm al-Qura (Makkah)", labelBn: "উম্মুল কুরা (মক্কা)" },
  { key: "egyptian", labelEn: "Egyptian General Authority", labelBn: "মিশরীয় জেনারেল অথরিটি" },
  { key: "north_america", labelEn: "ISNA (North America)", labelBn: "ইসনা (উত্তর আমেরিকা)" },
];

function getMethodParams(methodKey) {
  switch (methodKey) {
    case "mwl":
      return CalculationMethod.MuslimWorldLeague();
    case "umm_al_qura":
      return CalculationMethod.UmmAlQura();
    case "egyptian":
      return CalculationMethod.Egyptian();
    case "north_america":
      return CalculationMethod.NorthAmerica();
    case "karachi":
    default:
      return CalculationMethod.Karachi();
  }
}

export function getCityMeta(cityKey) {
  return PRESET_CITIES.find((c) => c.key === cityKey) || PRESET_CITIES[0];
}

export function computePrayerTimes({
  lat = 23.8103,
  lon = 90.4125,
  method = "karachi",
  hanafiAsr = true,
  date = new Date(),
} = {}) {
  const coords = new Coordinates(Number(lat), Number(lon));
  const params = getMethodParams(method);
  params.madhab = hanafiAsr ? Madhab.Hanafi : Madhab.Shafi;

  const pt = new PrayerTimes(coords, date, params);
  const qiblaBearing = Qibla(coords);

  const list = [
    { key: "fajr", labelEn: "Fajr", labelBn: "ফজর", time: pt.fajr },
    { key: "dhuhr", labelEn: "Dhuhr", labelBn: "যোহর", time: pt.dhuhr },
    { key: "asr", labelEn: "Asr", labelBn: "আসর", time: pt.asr },
    { key: "maghrib", labelEn: "Maghrib", labelBn: "মাগরিব", time: pt.maghrib },
    { key: "isha", labelEn: "Isha", labelBn: "ইশা", time: pt.isha },
  ];

  const nowMs = Date.now();
  let next = list.find((item) => item.time.getTime() > nowMs);
  if (!next) {
    const tomorrow = new Date(date);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowPt = new PrayerTimes(coords, tomorrow, params);
    next = { key: "fajr", labelEn: "Fajr", labelBn: "ফজর", time: tomorrowPt.fajr };
  }

  const diffMinutes = Math.max(0, Math.round((next.time.getTime() - nowMs) / 60000));
  const hoursLeft = Math.floor(diffMinutes / 60);
  const minsLeft = diffMinutes % 60;

  return {
    list,
    sunrise: pt.sunrise,
    next: {
      ...next,
      diffMinutes,
      countdownText: hoursLeft > 0 ? `${hoursLeft}h ${minsLeft}m` : `${minsLeft}m`,
    },
    qiblaDegrees: Math.round(qiblaBearing * 10) / 10,
  };
}

export function formatPrayerTime(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "--:--";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
