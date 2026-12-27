# Changelog

All notable changes to **Muhasabah** are documented in this file.

## [2.0.0] - 2026-12-27

### Added
- **5-Tab App Architecture (`AppShell`):** Responsive desktop sidebar and mobile floating bottom navigation (`Today`, `Deen`, `Ramadan`, `Insights`, `Settings`).
- **Today Dashboard:** Offline prayer times and next-prayer countdown via `adhan`, Hijri calendar date with offset support, completion progress ring, categorized deed ledger (`open / done / partial / missed / excused`), quantified steppers, Nightly Muhasaba Journal, Focus & Tasbih Timer, and Daily Hadith.
- **Deen Library:**
  - **QuranEnc.com Integration:** 114 Surahs with Bengali (Dr. Abu Bakr Zakaria + tafsir, Rowwad) and English translations, sanitized tafsir footnotes, Khatm progress bar, and Hifz tracker (`Sabaq / Sabqi / Manzil`).
  - **HadeethEnc.com Integration:** Categorized hadiths in Bengali and English with Arabic text, authenticity grades, explanations, and takeaways.
  - **Azkar & Dua:** Morning, Evening, After-Salah, and Daily Duas with tap-to-count progress bars.
  - **Saved Items:** Bookmarking for ayahs and hadiths with copy and delete actions.
- **Ramadan Hub:** Unified wrapper for the 30-day Ramadan Planner and Spiritual Wrapped.
- **Insights & Reports:** Current/longest streaks, 90-day consistency heatmap, 30-day category breakdown, 7-type Qada ledger, achievement badges, recent nightly reflections, printable PDF stylesheet, and JSON export.
- **4-Tab Settings Redesign:**
  - **Appearance & Language:** Moved BN/EN language switcher inside Settings; added 5 curated themes (`Celestial Light`, `Warm Sepia`, `Sacred Night`, `Emerald Sanctuary`, `Deep Slate`), 4 UI fonts, 3 Arabic script fonts, text size scaling (`Small / Normal / Large`), and optional Bold Text mode.
  - **Notifications:** Master toggle, browser permission prompt, test notification button, prayer lead-time alerts, daily Azkar/Muhasaba reminders, and quiet hours.
  - **Protection & Data:** 4-digit salted SHA-256 App PIN lock with auto-lock and lock-now overlay, Privacy Blur for personal notes, JSON backup export & restore, and source attribution.
  - **Worship & Deeds:** City selector, prayer calculation method, Hanafi/Standard Asr, Hijri offset, Qibla bearing, Excuse Mode, and custom deed manager.
- **Offline-First Guest Mode:** Full localStorage store mirroring backend shapes so every core feature works seamlessly without sign-in.
- **Unified PostgreSQL Backend Modules:** Added `deeds`, `deed_logs`, `daily_reflections`, `quran_progress`, `saved_items`, `qada_ledger`, and `user_preferences` tables plus modular routes (`/api/deeds`, `/api/content`, `/api/insights`, `/api/preferences`) with TTL caching.
- **Android Release APK (`v2.0.1` / `versionCode 21`):** Native Android WebView wrapper with direct `assets/www/` SPA asset serving, file picker support for JSON restore, back-button history navigation, generated mipmap launcher icons, and `npm run build:apk` script.

### Changed
- Refined global typography to a clean, minimal default (lighter weights and reduced italics).
- Removed standalone language and desktop sidebar theme toggles in favor of centralized Settings controls.
- Upgraded `lucide-react` to be React 19 compatible for clean Vercel installs without `--legacy-peer-deps`.
- Added root `vercel.json` SPA rewrites (`/(.*) -> /index.html`).

### Fixed
- Resolved theme color leaks across `Deep Slate` and `Emerald Sanctuary` (`.border-beam`, `.divine-gold-card`, Save button, SVG ring, slider accent, and toast border).
- Fixed Vite CSS override reliability via dedicated `src/styles/appearance.css` and direct root CSS variables.
- Fixed Hijri offset live sync in the sidebar and preserved active tab when unlocking App PIN lock.
- Fixed Android WebView `"Webpage not available"` error by replacing empty `AssetsPathHandler` fallback responses with direct `assets/www/` serving and SPA fallback.
- Fixed ESLint flat config for `eslint-plugin-react-hooks@5.1.0-rc.0`.

### Security
- Added `.env.development`, `.env.production`, Android keystores, APKs, and build artifacts to `.gitignore`.
- Sanitized external QuranEnc footnotes as plain text instead of injecting raw HTML.
- Added `https://appassets.androidplatform.net` to default backend CORS origins.
