// @ts-ignore
import { Pool } from "pg";
import { config } from "../config";

const pool = new Pool({
  connectionString: config.database.url,
  ssl: { rejectUnauthorized: false },
});

pool.on("connect", () => {
  console.log("✅ Connected to PostgreSQL database");
});

pool.on("error", (err: any) => {
  console.error("❌ Unexpected database error:", err);
});

export const query = async (text: string, params?: any[]) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log("Executed query", { text: text.substring(0, 80), duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error("Database query error:", error);
    throw error;
  }
};

export const getClient = async () => {
  const client = await pool.connect();
  return client;
};

/**
 * Initialize application-specific tables.
 * Better Auth creates its own tables (user, session, account, verification)
 * automatically on first run. We only manage our app tables here.
 *
 * Better Auth user IDs are TEXT (UUID), so foreign keys use TEXT.
 */
export const initDatabase = async () => {
  try {
    // Legacy muhasaba_logs (kept for backward compatibility)
    await query(`
      CREATE TABLE IF NOT EXISTS muhasaba_logs (
        id SERIAL PRIMARY KEY,
        task_name VARCHAR(255) NOT NULL,
        is_completed BOOLEAN DEFAULT false,
        log_date DATE DEFAULT CURRENT_DATE,
        note TEXT,
        user_id TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Ramadan planner reports (kept separate & intact)
    await query(`
      CREATE TABLE IF NOT EXISTS ramadan_reports (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        day_number INTEGER NOT NULL,
        log_date DATE DEFAULT CURRENT_DATE,

        -- Core Ibadah
        is_fasting BOOLEAN DEFAULT false,
        salah_fajr BOOLEAN DEFAULT false,
        salah_dhuhr BOOLEAN DEFAULT false,
        salah_asr BOOLEAN DEFAULT false,
        salah_maghrib BOOLEAN DEFAULT false,
        salah_isha BOOLEAN DEFAULT false,
        taraweeh BOOLEAN DEFAULT false,
        tahajjud BOOLEAN DEFAULT false,
        duha BOOLEAN DEFAULT false,
        tahiyatul_masjid BOOLEAN DEFAULT false,
        tahiyatul_wudu BOOLEAN DEFAULT false,

        -- Sunnat/Nawafil
        sunnat_fajr BOOLEAN DEFAULT false,
        sunnat_dhuhr BOOLEAN DEFAULT false,
        sunnat_asr BOOLEAN DEFAULT false,
        sunnat_maghrib BOOLEAN DEFAULT false,
        sunnat_isha BOOLEAN DEFAULT false,

        -- Quran Tracker
        quran_para INTEGER,
        quran_page INTEGER,
        quran_ayat INTEGER,
        quran_progress VARCHAR(255),

        -- Daily Checklist
        sokal_er_zikr BOOLEAN DEFAULT false,
        shondha_er_zikr BOOLEAN DEFAULT false,
        had_sadaqah BOOLEAN DEFAULT false,
        daily_task BOOLEAN DEFAULT false,
        jamaat_salat BOOLEAN DEFAULT false,
        istighfar_70 BOOLEAN DEFAULT false,
        quran_translation BOOLEAN DEFAULT false,
        allahur_naam_shikkha BOOLEAN DEFAULT false,
        diner_ayat_shikkha BOOLEAN DEFAULT false,
        diner_hadith_shikkha BOOLEAN DEFAULT false,
        miswak BOOLEAN DEFAULT false,
        calling_relative BOOLEAN DEFAULT false,
        learning_new BOOLEAN DEFAULT false,

        -- Metrics
        spiritual_energy INTEGER DEFAULT 5 CHECK (spiritual_energy >= 1 AND spiritual_energy <= 10),
        reflection_note TEXT,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, day_number)
      )
    `);

    // Unified deeds (Prayers + Sunnah + Tazkiyah Habits + Custom)
    await query(`
      CREATE TABLE IF NOT EXISTS deeds (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        slug VARCHAR(100) NOT NULL,
        title_en VARCHAR(255) NOT NULL,
        title_bn VARCHAR(255) NOT NULL,
        category VARCHAR(50) NOT NULL DEFAULT 'custom',
        unit VARCHAR(30) NOT NULL DEFAULT 'tick',
        target_value INTEGER DEFAULT 1,
        schedule_rule VARCHAR(30) NOT NULL DEFAULT 'daily',
        is_active BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, slug)
      )
    `);

    // Daily deed logs with rich statuses (open | done | partial | missed | excused)
    await query(`
      CREATE TABLE IF NOT EXISTS deed_logs (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        deed_id INTEGER NOT NULL REFERENCES deeds(id) ON DELETE CASCADE,
        log_date DATE NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'open',
        value INTEGER DEFAULT 0,
        note TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, deed_id, log_date)
      )
    `);

    // Nightly Muhasaba journal & spiritual mood
    await query(`
      CREATE TABLE IF NOT EXISTS daily_reflections (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        log_date DATE NOT NULL,
        mood VARCHAR(30) DEFAULT 'good',
        energy INTEGER DEFAULT 5 CHECK (energy >= 1 AND energy <= 10),
        gratitude TEXT,
        istighfar TEXT,
        intention TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, log_date)
      )
    `);

    // Quran Khatm & Hifz progress
    await query(`
      CREATE TABLE IF NOT EXISTS quran_progress (
        user_id TEXT PRIMARY KEY,
        current_surah INTEGER DEFAULT 1,
        current_ayah INTEGER DEFAULT 1,
        khatm_count INTEGER DEFAULT 0,
        daily_target_pages INTEGER DEFAULT 2,
        hifz_entries JSONB DEFAULT '[]'::jsonb,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Bookmarked Ayahs, Hadiths, and Duas
    await query(`
      CREATE TABLE IF NOT EXISTS saved_items (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        item_type VARCHAR(20) NOT NULL,
        item_key VARCHAR(120) NOT NULL,
        title TEXT,
        arabic TEXT,
        translation TEXT,
        meta JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, item_type, item_key)
      )
    `);

    // Qada (makeup prayer & fast) ledger
    await query(`
      CREATE TABLE IF NOT EXISTS qada_ledger (
        user_id TEXT NOT NULL,
        qada_type VARCHAR(30) NOT NULL,
        count INTEGER NOT NULL DEFAULT 0,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, qada_type)
      )
    `);

    // User location, prayer calculation, Hijri offset, and app preferences
    await query(`
      CREATE TABLE IF NOT EXISTS user_preferences (
        user_id TEXT PRIMARY KEY,
        city_key VARCHAR(60) DEFAULT 'dhaka',
        lat DOUBLE PRECISION DEFAULT 23.8103,
        lon DOUBLE PRECISION DEFAULT 90.4125,
        prayer_method VARCHAR(40) DEFAULT 'karachi',
        hanafi_asr BOOLEAN DEFAULT true,
        hijri_offset INTEGER DEFAULT 0,
        excuse_active BOOLEAN DEFAULT false,
        show_ramadan_tab BOOLEAN DEFAULT true,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Helpful indexes
    await query(`CREATE INDEX IF NOT EXISTS idx_deeds_user ON deeds(user_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_deed_logs_user_date ON deed_logs(user_id, log_date)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_daily_reflections_user_date ON daily_reflections(user_id, log_date)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_saved_items_user ON saved_items(user_id)`);

    console.log("✅ App tables initialized successfully");
  } catch (error) {
    console.error("❌ Error initializing app tables:", error);
    throw error;
  }
};

export default pool;
