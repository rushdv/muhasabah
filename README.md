# Muhasabah

**Version `2.0.0`** · Live Web App: [https://muhasabah.vercel.app](https://muhasabah.vercel.app) · Android APK: [GitHub Releases](https://github.com/rushdv/muhasabah/releases/latest)

An Islamic personal hub for daily Muhasabah, Tazkiyah habit tracking, Quran & Hadith study, offline prayer times, and Ramadan planning — available on **Web** and **Android**.

## Core Modules (5-Tab App Architecture)

1. **Today (`/today`)** — Hijri & Gregorian date, offline prayer times & live countdown (`adhan`), daily completion ring, categorized deed ledger (`Prayers`, `Sunnah`, `Tazkiyah`, `Custom`) with `Done / Partial / Missed / Excused` states, quantified steppers, Nightly Muhasaba Journal, Focus & Tasbih Timer, and Hadith of the Day.
2. **Deen Library (`/deen`)** —
   - **Quran:** All 114 Surahs with Bengali & English translations and sanitized tafsir footnotes via **QuranEnc.com**, plus **Khatm** progress and **Hifz** tracker (`Sabaq / Sabqi / Manzil`).
   - **Hadith:** Categorized hadiths with Arabic text, Bengali/English translations, authenticity grades, explanations, and takeaways via **HadeethEnc.com**.
   - **Azkar & Dua:** Curated morning, evening, after-salah, and daily duas with interactive tap counters.
   - **Saved:** Bookmarked ayahs and hadiths with copy and delete support.
3. **Ramadan Hub (`/ramadan`)** — Dedicated 30-day Ramadan Planner and Spiritual Wrapped analytics.
4. **Insights (`/insights`)** — Current/longest streaks, 90-day consistency heatmap, 30-day category breakdown, 7-type Qada ledger, achievement badges, recent nightly reflections, printable PDF report, and JSON export.
5. **Settings (`/settings`)** — Organized into 4 clean tabs:
   - **Appearance:** Bengali/English language switch, 5 themes (`Celestial Light`, `Warm Sepia`, `Sacred Night`, `Emerald Sanctuary`, `Deep Slate`), 4 UI fonts, 3 Arabic script fonts, text size (`Small / Normal / Large`), and optional Bold Text mode.
   - **Notifications:** Master alerts toggle, prayer time lead alerts, Morning/Evening Azkar & Nightly Muhasaba reminders, quiet hours, and live test notification.
   - **Protection:** Account & sync, 4-digit salted SHA-256 App PIN lock (with auto-lock & lock-now), Privacy Blur for personal notes, JSON backup export/restore, and source credits.
   - **Worship:** City selector, prayer calculation method, Hanafi/Standard Asr, Hijri day offset, Qibla bearing, Excuse Mode, and custom deed manager.

## Project Structure

```text
muhasabah/
├── src/
│   ├── api/                # Axios client + v2 API wrappers (with QuranEnc/HadeethEnc fallback)
│   ├── components/         # Shared components (AuthModal, PinLockScreen, ThemeToggle, Logo)
│   ├── context/            # LanguageContext & multi-theme/font ThemeContext
│   ├── data/               # 114 Surah metadata & curated Azkar/Dua collection
│   ├── features/           # today, deen, ramadan, insights, settings modules
│   ├── hooks/              # Notification scheduler & utility hooks
│   ├── layouts/            # Responsive 5-tab AppShell (sidebar + mobile bottom nav)
│   ├── lib/                # Hijri calendar, adhan prayer engine, appLock, guestStore, notifications
│   ├── pages/              # Login, RamadanPlanner, RamadanWrapped, legacy pages
│   └── styles/             # appearance.css runtime theme/font/privacy overrides
├── server/
│   └── src/
│       ├── auth/           # Better Auth (Email/Password + Google OAuth + cookie sessions)
│       ├── config/         # Environment & CORS config
│       ├── db/             # PostgreSQL schema initialization (UUID user_id compatible)
│       └── modules/        # deeds, content (QuranEnc/HadeethEnc gateway), insights, preferences
├── android/                # Native Android WebView wrapper (signed release APK)
└── scripts/build-apk.mjs   # Automated production frontend + signed APK builder
```

## Getting Started

### Frontend

```bash
npm install
npm run dev      # Local dev server (http://localhost:5173)
npm run lint     # ESLint check
npm run build    # Production build
npm run build:apk # Build signed Android release APK into releases/
```

### Backend

```bash
cd server
npm install
cp .env.example .env
npm run dev      # Local API server (http://localhost:3000)
npm run build    # TypeScript compilation
```

## Environment Variables

### Frontend (`.env` / `.env.local`)
```env
VITE_API_URL=http://localhost:3000
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

### Backend (`server/.env`)
```env
DATABASE_URL=postgresql://...
BETTER_AUTH_SECRET=your-secret-key
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
PORT=3000
NODE_ENV=development
CORS_ORIGINS=https://muhasabah.vercel.app,https://appassets.androidplatform.net,http://localhost:5173
```

## Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, TanStack Query, React Router 7, Axios, Adhan, Sonner
- **Backend:** Node.js, Express, TypeScript, PostgreSQL (Neon), Better Auth, Kysely
- **Mobile:** Native Android WebView wrapper (Kotlin, AGP 9.5, Gradle 9.6, APK Signature v2)
- **Deployment:** Vercel (Web & Serverless API)

## Credits & Attribution

Quran translations, tafsir footnotes, and authentic hadith content are gratefully provided for free by:
- [QuranEnc.com](https://quranenc.com)
- [HadeethEnc.com](https://hadeethenc.com)
- [IslamHouse.com](https://islamhouse.com)
- [IslamicContent.org](https://islamiccontent.org)
