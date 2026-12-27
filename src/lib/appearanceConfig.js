export const THEME_OPTIONS = [
  {
    id: "light",
    labelEn: "Celestial Light",
    labelBn: "সেলেস্টিয়াল লাইট",
    descEn: "Warm ivory & soft gold",
    descBn: "হালকা আইভরি ও সোনালি",
    isDark: false,
    swatches: ["#fdfaf3", "#c5a059", "#0f172a"],
    vars: {
      "--app-bg-gradient": "radial-gradient(circle at 50% 25%, #fdfaf3, #f5efe0)",
      "--app-body-bg": "#fdfaf3",
      "--app-body-fg": "#0f172a",
      "--app-card-bg": "rgba(255, 255, 255, 0.82)",
      "--app-card-border": "rgba(197, 160, 89, 0.2)",
      "--app-hero-bg": "#0f172a",
      "--app-hero-fg": "#fdfaf3",
      "--app-hero-border": "rgba(197, 160, 89, 0.3)",
      "--app-sidebar-bg": "rgba(255, 255, 255, 0.78)",
      "--app-nav-bg": "rgba(255, 255, 255, 0.92)",
      "--color-gold-soft": "#c5a059",
      "--color-gold-rich": "#a37c35",
      "--color-gold-glow": "#e2c08d",
      "--color-champagne-cool": "#d4b483",
      "--app-beam-color": "rgba(197, 160, 89, 0.55)",
      "--app-hero-shadow": "0 12px 32px rgba(15, 23, 42, 0.14)",
      "--color-obsidian-900": "#0f172a",
      "--color-obsidian-950": "#020617",
      "--color-marfil": "#fdfaf3",
    },
  },
  {
    id: "sepia",
    labelEn: "Warm Sepia",
    labelBn: "ওয়ার্ম সেপিয়া",
    descEn: "Rich parchment & bronze",
    descBn: "চোখের আরামদায়ক কাগজী ভাব",
    isDark: false,
    swatches: ["#efe4ce", "#9a6b32", "#2b2115"],
    vars: {
      "--app-bg-gradient": "radial-gradient(circle at 35% 20%, #f3ead6, #e5d6b8)",
      "--app-body-bg": "#efe4ce",
      "--app-body-fg": "#2b2115",
      "--app-card-bg": "rgba(250, 243, 229, 0.88)",
      "--app-card-border": "rgba(154, 107, 50, 0.28)",
      "--app-hero-bg": "#2b2115",
      "--app-hero-fg": "#fbf4e6",
      "--app-hero-border": "rgba(184, 138, 72, 0.4)",
      "--app-sidebar-bg": "rgba(239, 228, 206, 0.88)",
      "--app-nav-bg": "rgba(244, 235, 217, 0.95)",
      "--color-gold-soft": "#b38343",
      "--color-gold-rich": "#8c5f27",
      "--color-gold-glow": "#dfbe8b",
      "--color-champagne-cool": "#c99d62",
      "--app-beam-color": "rgba(154, 107, 50, 0.5)",
      "--app-hero-shadow": "0 12px 32px rgba(43, 33, 21, 0.16)",
      "--color-obsidian-900": "#3a2d1d",
      "--color-obsidian-950": "#2b2115",
      "--color-marfil": "#faf3e5",
    },
  },
  {
    id: "dark",
    labelEn: "Sacred Night",
    labelBn: "স্যাক্রেড নাইট",
    descEn: "Deep obsidian & gold",
    descBn: "গভীর রাত ও সোনালি আভা",
    isDark: true,
    swatches: ["#020617", "#c5a059", "#0f172a"],
    vars: {
      "--app-bg-gradient": "radial-gradient(circle at 12% 10%, #0f172a 0%, #020617 48%, #010409 100%)",
      "--app-body-bg": "#020617",
      "--app-body-fg": "#f1f5f9",
      "--app-card-bg": "rgba(15, 23, 42, 0.62)",
      "--app-card-border": "rgba(255, 255, 255, 0.1)",
      "--app-hero-bg": "rgba(15, 23, 42, 0.8)",
      "--app-hero-fg": "#fdfaf3",
      "--app-hero-border": "rgba(212, 180, 131, 0.3)",
      "--app-sidebar-bg": "rgba(2, 6, 23, 0.8)",
      "--app-nav-bg": "rgba(15, 23, 42, 0.92)",
      "--color-gold-soft": "#c5a059",
      "--color-gold-rich": "#d4b483",
      "--color-gold-glow": "#e2c08d",
      "--color-champagne-cool": "#d4b483",
      "--app-beam-color": "rgba(212, 180, 131, 0.55)",
      "--app-hero-shadow": "0 12px 36px rgba(163, 124, 53, 0.16)",
      "--color-obsidian-900": "#0f172a",
      "--color-obsidian-950": "#020617",
      "--color-marfil": "#fdfaf3",
    },
  },
  {
    id: "emerald",
    labelEn: "Emerald Sanctuary",
    labelBn: "এমেরাল্ড ডার্ক",
    descEn: "Deep forest & emerald",
    descBn: "গভীর সবুজ ও প্রশান্ত আভা",
    isDark: true,
    swatches: ["#031915", "#34d399", "#0a2d24"],
    vars: {
      "--app-bg-gradient": "radial-gradient(circle at 15% 12%, #0e3a2f 0%, #05201a 50%, #02110e 100%)",
      "--app-body-bg": "#031915",
      "--app-body-fg": "#ecfdf5",
      "--app-card-bg": "rgba(10, 45, 36, 0.72)",
      "--app-card-border": "rgba(52, 211, 153, 0.18)",
      "--app-hero-bg": "rgba(7, 36, 28, 0.88)",
      "--app-hero-fg": "#ecfdf5",
      "--app-hero-border": "rgba(52, 211, 153, 0.32)",
      "--app-sidebar-bg": "rgba(3, 25, 21, 0.86)",
      "--app-nav-bg": "rgba(8, 38, 30, 0.94)",
      "--color-gold-soft": "#34d399",
      "--color-gold-rich": "#10b981",
      "--color-gold-glow": "#a7f3d0",
      "--color-champagne-cool": "#34d399",
      "--app-beam-color": "rgba(52, 211, 153, 0.45)",
      "--app-hero-shadow": "0 12px 36px rgba(16, 185, 129, 0.15)",
      "--color-obsidian-900": "#0a2d24",
      "--color-obsidian-950": "#031915",
      "--color-marfil": "#ecfdf5",
    },
  },
  {
    id: "slate",
    labelEn: "Deep Slate",
    labelBn: "ডিপ স্লেট",
    descEn: "Minimal charcoal silver",
    descBn: "মিনিমাল চারকোল ও সিলভার",
    isDark: true,
    swatches: ["#0d1117", "#94a3b8", "#161b22"],
    vars: {
      "--app-bg-gradient": "radial-gradient(circle at 15% 10%, #1f2633 0%, #11161f 52%, #0a0d12 100%)",
      "--app-body-bg": "#0d1117",
      "--app-body-fg": "#e2e8f0",
      "--app-card-bg": "rgba(22, 27, 34, 0.76)",
      "--app-card-border": "rgba(148, 163, 184, 0.18)",
      "--app-hero-bg": "rgba(22, 27, 34, 0.92)",
      "--app-hero-fg": "#f8fafc",
      "--app-hero-border": "rgba(148, 163, 184, 0.28)",
      "--app-sidebar-bg": "rgba(13, 17, 23, 0.86)",
      "--app-nav-bg": "rgba(22, 27, 34, 0.95)",
      "--color-gold-soft": "#94a3b8",
      "--color-gold-rich": "#cbd5e1",
      "--color-gold-glow": "#e2e8f0",
      "--color-champagne-cool": "#cbd5e1",
      "--app-beam-color": "rgba(148, 163, 184, 0.38)",
      "--app-hero-shadow": "0 12px 36px rgba(2, 6, 23, 0.45)",
      "--color-obsidian-900": "#161b22",
      "--color-obsidian-950": "#0d1117",
      "--color-marfil": "#f8fafc",
    },
  },
];

export const FONT_OPTIONS = [
  {
    id: "sans",
    labelEn: "Clean Sans",
    labelBn: "ক্লিন স্যান্স",
    stack: "'Inter', 'Hind Siliguri', sans-serif",
    headingStack: "'Inter', 'Hind Siliguri', sans-serif",
    sampleEn: "Peace in daily remembrance",
    sampleBn: "দৈনিক স্মরণে অন্তরের প্রশান্তি",
  },
  {
    id: "serif",
    labelEn: "Editorial Serif",
    labelBn: "এডিটোরিয়াল সেরিফ",
    stack: "'Lora', 'Noto Serif Bengali', Georgia, serif",
    headingStack: "'Playfair Display', 'Noto Serif Bengali', serif",
    sampleEn: "Peace in daily remembrance",
    sampleBn: "দৈনিক স্মরণে অন্তরের প্রশান্তি",
  },
  {
    id: "rounded",
    labelEn: "Soft Rounded",
    labelBn: "সফট রাউন্ডেড",
    stack: "'Nunito', 'Baloo Da 2', sans-serif",
    headingStack: "'Nunito', 'Baloo Da 2', sans-serif",
    sampleEn: "Peace in daily remembrance",
    sampleBn: "দৈনিক স্মরণে অন্তরের প্রশান্তি",
  },
  {
    id: "classic",
    labelEn: "Crisp Minimal",
    labelBn: "ক্রিস্প মিনিমাল",
    stack: "'IBM Plex Sans', 'Noto Sans Bengali', sans-serif",
    headingStack: "'IBM Plex Sans', 'Noto Sans Bengali', sans-serif",
    sampleEn: "Peace in daily remembrance",
    sampleBn: "দৈনিক স্মরণে অন্তরের প্রশান্তি",
  },
];

export const ARABIC_FONT_OPTIONS = [
  {
    id: "amiri",
    labelEn: "Amiri (Classic Naskh)",
    labelBn: "আমিরি (ক্লাসিক নাসখ)",
    stack: "'Amiri', serif",
  },
  {
    id: "scheherazade",
    labelEn: "Scheherazade New (Uthmani)",
    labelBn: "শাহেরাজাদ নিউ (উসমানি)",
    stack: "'Scheherazade New', serif",
  },
  {
    id: "naskh",
    labelEn: "Noto Naskh Arabic (Clean)",
    labelBn: "নোটো নাসখ আরবি (সহজপাঠ্য)",
    stack: "'Noto Naskh Arabic', serif",
  },
];

export const TEXT_SIZE_OPTIONS = [
  { id: "sm", labelEn: "Small", labelBn: "ছোট", rootSize: "14px" },
  { id: "md", labelEn: "Normal", labelBn: "স্বাভাবিক", rootSize: "16px" },
  { id: "lg", labelEn: "Large", labelBn: "বড়", rootSize: "18.5px" },
];

export function getThemeOption(themeId) {
  return THEME_OPTIONS.find((t) => t.id === themeId) || THEME_OPTIONS[0];
}

export function getFontOption(fontId) {
  return FONT_OPTIONS.find((f) => f.id === fontId) || FONT_OPTIONS[0];
}

export function getArabicFontOption(fontId) {
  return ARABIC_FONT_OPTIONS.find((f) => f.id === fontId) || ARABIC_FONT_OPTIONS[0];
}

export function getTextSizeOption(sizeId) {
  return TEXT_SIZE_OPTIONS.find((s) => s.id === sizeId) || TEXT_SIZE_OPTIONS[1];
}

export function isDarkTheme(themeId) {
  return getThemeOption(themeId).isDark;
}
