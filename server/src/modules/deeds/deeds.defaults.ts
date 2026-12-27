export interface DefaultDeed {
  slug: string;
  title_en: string;
  title_bn: string;
  category: "prayers" | "sunnah" | "tazkiyah" | "custom";
  unit: "tick" | "minutes" | "pages" | "count" | "rakats";
  target_value: number;
  schedule_rule: "daily" | "friday" | "ramadan";
  sort_order: number;
}

export const DEFAULT_DEEDS: DefaultDeed[] = [
  // Fard Prayers (5)
  {
    slug: "fajr",
    title_en: "Fajr Prayer",
    title_bn: "ফজর সালাত",
    category: "prayers",
    unit: "tick",
    target_value: 1,
    schedule_rule: "daily",
    sort_order: 1,
  },
  {
    slug: "dhuhr",
    title_en: "Dhuhr Prayer",
    title_bn: "যোহর সালাত",
    category: "prayers",
    unit: "tick",
    target_value: 1,
    schedule_rule: "daily",
    sort_order: 2,
  },
  {
    slug: "asr",
    title_en: "Asr Prayer",
    title_bn: "আসর সালাত",
    category: "prayers",
    unit: "tick",
    target_value: 1,
    schedule_rule: "daily",
    sort_order: 3,
  },
  {
    slug: "maghrib",
    title_en: "Maghrib Prayer",
    title_bn: "মাগরিব সালাত",
    category: "prayers",
    unit: "tick",
    target_value: 1,
    schedule_rule: "daily",
    sort_order: 4,
  },
  {
    slug: "isha",
    title_en: "Isha Prayer",
    title_bn: "ইশা সালাত",
    category: "prayers",
    unit: "tick",
    target_value: 1,
    schedule_rule: "daily",
    sort_order: 5,
  },

  // Sunnah & Nafl
  {
    slug: "sunnah_rawatib",
    title_en: "Sunnah Rawatib",
    title_bn: "সুন্নাহ রাওয়াতিব (১২ রাকাত)",
    category: "sunnah",
    unit: "rakats",
    target_value: 12,
    schedule_rule: "daily",
    sort_order: 10,
  },
  {
    slug: "witr_tahajjud",
    title_en: "Witr / Tahajjud",
    title_bn: "বিতর / তাহাজ্জুদ",
    category: "sunnah",
    unit: "tick",
    target_value: 1,
    schedule_rule: "daily",
    sort_order: 11,
  },
  {
    slug: "duha",
    title_en: "Duha Prayer",
    title_bn: "সালাতুদ দুহা",
    category: "sunnah",
    unit: "rakats",
    target_value: 2,
    schedule_rule: "daily",
    sort_order: 12,
  },
  {
    slug: "surah_kahf",
    title_en: "Surah Al-Kahf (Friday)",
    title_bn: "সূরা আল-কাহফ (জুমুআ)",
    category: "sunnah",
    unit: "tick",
    target_value: 1,
    schedule_rule: "friday",
    sort_order: 13,
  },

  // Tazkiyah Habits
  {
    slug: "morning_azkar",
    title_en: "Morning Azkar",
    title_bn: "সকালের আজকার",
    category: "tazkiyah",
    unit: "tick",
    target_value: 1,
    schedule_rule: "daily",
    sort_order: 20,
  },
  {
    slug: "evening_azkar",
    title_en: "Evening Azkar",
    title_bn: "সন্ধ্যার আজকার",
    category: "tazkiyah",
    unit: "tick",
    target_value: 1,
    schedule_rule: "daily",
    sort_order: 21,
  },
  {
    slug: "quran_reading",
    title_en: "Quran Reading & Reflection",
    title_bn: "কুরআন তিলাওয়াত ও তাদাব্বুর",
    category: "tazkiyah",
    unit: "minutes",
    target_value: 20,
    schedule_rule: "daily",
    sort_order: 22,
  },
  {
    slug: "islamic_learning",
    title_en: "Islamic Learning",
    title_bn: "ইসলামিক জ্ঞান অর্জন",
    category: "tazkiyah",
    unit: "minutes",
    target_value: 20,
    schedule_rule: "daily",
    sort_order: 23,
  },
  {
    slug: "exercise",
    title_en: "Physical Exercise",
    title_bn: "শরীরচর্চা / হাঁটা",
    category: "tazkiyah",
    unit: "minutes",
    target_value: 25,
    schedule_rule: "daily",
    sort_order: 24,
  },
  {
    slug: "sadaqah_kindness",
    title_en: "Sadaqah / Act of Kindness",
    title_bn: "সাদাকাহ / ভালো কাজ",
    category: "tazkiyah",
    unit: "tick",
    target_value: 1,
    schedule_rule: "daily",
    sort_order: 25,
  },
];
