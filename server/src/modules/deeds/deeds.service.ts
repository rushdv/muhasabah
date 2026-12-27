import { query } from "../../db/database";
import { DEFAULT_DEEDS } from "./deeds.defaults";

const VALID_STATUSES = new Set(["open", "done", "partial", "missed", "excused"]);
const VALID_CATEGORIES = new Set(["prayers", "sunnah", "tazkiyah", "custom"]);
const VALID_UNITS = new Set(["tick", "minutes", "pages", "count", "rakats"]);
const VALID_SCHEDULES = new Set(["daily", "friday", "ramadan"]);
const VALID_MOODS = new Set(["excellent", "good", "okay", "difficult"]);

export function isValidDateKey(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

export async function ensureUserDeeds(userId: string): Promise<void> {
  const existing = await query("SELECT COUNT(*)::int AS cnt FROM deeds WHERE user_id = $1", [userId]);
  if (existing.rows[0]?.cnt > 0) return;

  for (const d of DEFAULT_DEEDS) {
    await query(
      `INSERT INTO deeds (user_id, slug, title_en, title_bn, category, unit, target_value, schedule_rule, is_active, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, $9)
       ON CONFLICT (user_id, slug) DO NOTHING`,
      [userId, d.slug, d.title_en, d.title_bn, d.category, d.unit, d.target_value, d.schedule_rule, d.sort_order]
    );
  }
}

export async function listUserDeeds(userId: string) {
  await ensureUserDeeds(userId);
  const res = await query(
    `SELECT * FROM deeds WHERE user_id = $1 ORDER BY sort_order ASC, id ASC`,
    [userId]
  );
  return res.rows;
}

export async function createCustomDeed(
  userId: string,
  payload: {
    title_en?: string;
    title_bn?: string;
    category?: string;
    unit?: string;
    target_value?: number;
    schedule_rule?: string;
  }
) {
  await ensureUserDeeds(userId);
  const titleEn = (payload.title_en || payload.title_bn || "").trim();
  const titleBn = (payload.title_bn || payload.title_en || "").trim();
  if (!titleEn) {
    throw new Error("Title is required");
  }

  const category = VALID_CATEGORIES.has(payload.category || "") ? payload.category! : "custom";
  const unit = VALID_UNITS.has(payload.unit || "") ? payload.unit! : "tick";
  const schedule = VALID_SCHEDULES.has(payload.schedule_rule || "") ? payload.schedule_rule! : "daily";
  const targetValue = Math.max(1, Math.min(10000, Math.round(Number(payload.target_value) || 1)));
  const slug = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const maxSortRes = await query(
    "SELECT COALESCE(MAX(sort_order), 50)::int AS max_sort FROM deeds WHERE user_id = $1",
    [userId]
  );
  const sortOrder = (maxSortRes.rows[0]?.max_sort || 50) + 1;

  const res = await query(
    `INSERT INTO deeds (user_id, slug, title_en, title_bn, category, unit, target_value, schedule_rule, is_active, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, $9)
     RETURNING *`,
    [userId, slug, titleEn.slice(0, 255), titleBn.slice(0, 255), category, unit, targetValue, schedule, sortOrder]
  );
  return res.rows[0];
}

export async function updateDeed(
  userId: string,
  deedId: number,
  payload: {
    title_en?: string;
    title_bn?: string;
    target_value?: number;
    is_active?: boolean;
    schedule_rule?: string;
  }
) {
  const existing = await query("SELECT * FROM deeds WHERE id = $1 AND user_id = $2", [deedId, userId]);
  if (existing.rows.length === 0) return null;

  const current = existing.rows[0];
  const titleEn = typeof payload.title_en === "string" && payload.title_en.trim()
    ? payload.title_en.trim().slice(0, 255)
    : current.title_en;
  const titleBn = typeof payload.title_bn === "string" && payload.title_bn.trim()
    ? payload.title_bn.trim().slice(0, 255)
    : current.title_bn;
  const targetValue = payload.target_value !== undefined
    ? Math.max(1, Math.min(10000, Math.round(Number(payload.target_value) || 1)))
    : current.target_value;
  const isActive = typeof payload.is_active === "boolean" ? payload.is_active : current.is_active;
  const scheduleRule = VALID_SCHEDULES.has(payload.schedule_rule || "")
    ? payload.schedule_rule!
    : current.schedule_rule;

  const res = await query(
    `UPDATE deeds
     SET title_en = $1, title_bn = $2, target_value = $3, is_active = $4, schedule_rule = $5
     WHERE id = $6 AND user_id = $7
     RETURNING *`,
    [titleEn, titleBn, targetValue, isActive, scheduleRule, deedId, userId]
  );
  return res.rows[0];
}

export async function deleteDeed(userId: string, deedId: number): Promise<boolean> {
  const res = await query("DELETE FROM deeds WHERE id = $1 AND user_id = $2 RETURNING id", [deedId, userId]);
  return res.rows.length > 0;
}

export async function getDayLedger(userId: string, dateStr: string) {
  await ensureUserDeeds(userId);
  const [deedsRes, logsRes, reflectionRes] = await Promise.all([
    query(`SELECT * FROM deeds WHERE user_id = $1 ORDER BY sort_order ASC, id ASC`, [userId]),
    query(
      `SELECT id, deed_id, TO_CHAR(log_date, 'YYYY-MM-DD') AS log_date, status, value, note, updated_at
       FROM deed_logs
       WHERE user_id = $1 AND log_date = $2::date`,
      [userId, dateStr]
    ),
    query(
      `SELECT id, TO_CHAR(log_date, 'YYYY-MM-DD') AS log_date, mood, energy, gratitude, istighfar, intention, updated_at
       FROM daily_reflections
       WHERE user_id = $1 AND log_date = $2::date`,
      [userId, dateStr]
    ),
  ]);

  return {
    date: dateStr,
    deeds: deedsRes.rows,
    logs: logsRes.rows,
    reflection: reflectionRes.rows[0] || null,
  };
}

export async function upsertDeedLog(
  userId: string,
  payload: { deed_id: number; log_date: string; status: string; value?: number; note?: string | null }
) {
  if (!isValidDateKey(payload.log_date)) {
    throw new Error("Invalid log_date format (expected YYYY-MM-DD)");
  }
  const status = VALID_STATUSES.has(payload.status) ? payload.status : "open";
  const value = Math.max(0, Math.min(100000, Math.round(Number(payload.value) || 0)));

  // Verify deed belongs to user
  const deedCheck = await query("SELECT id FROM deeds WHERE id = $1 AND user_id = $2", [
    payload.deed_id,
    userId,
  ]);
  if (deedCheck.rows.length === 0) {
    return null;
  }

  const res = await query(
    `INSERT INTO deed_logs (user_id, deed_id, log_date, status, value, note, updated_at)
     VALUES ($1, $2, $3::date, $4, $5, $6, CURRENT_TIMESTAMP)
     ON CONFLICT (user_id, deed_id, log_date)
     DO UPDATE SET status = EXCLUDED.status, value = EXCLUDED.value, note = EXCLUDED.note, updated_at = CURRENT_TIMESTAMP
     RETURNING id, deed_id, TO_CHAR(log_date, 'YYYY-MM-DD') AS log_date, status, value, note, updated_at`,
    [userId, payload.deed_id, payload.log_date, status, value, payload.note || null]
  );
  return res.rows[0];
}

export async function upsertReflection(
  userId: string,
  payload: {
    log_date: string;
    mood?: string;
    energy?: number;
    gratitude?: string;
    istighfar?: string;
    intention?: string;
  }
) {
  if (!isValidDateKey(payload.log_date)) {
    throw new Error("Invalid log_date format (expected YYYY-MM-DD)");
  }
  const mood = VALID_MOODS.has(payload.mood || "") ? payload.mood! : "good";
  const energy = Math.max(1, Math.min(10, Math.round(Number(payload.energy) || 5)));

  const res = await query(
    `INSERT INTO daily_reflections (user_id, log_date, mood, energy, gratitude, istighfar, intention, updated_at)
     VALUES ($1, $2::date, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
     ON CONFLICT (user_id, log_date)
     DO UPDATE SET
       mood = EXCLUDED.mood,
       energy = EXCLUDED.energy,
       gratitude = EXCLUDED.gratitude,
       istighfar = EXCLUDED.istighfar,
       intention = EXCLUDED.intention,
       updated_at = CURRENT_TIMESTAMP
     RETURNING id, TO_CHAR(log_date, 'YYYY-MM-DD') AS log_date, mood, energy, gratitude, istighfar, intention, updated_at`,
    [
      userId,
      payload.log_date,
      mood,
      energy,
      payload.gratitude ?? "",
      payload.istighfar ?? "",
      payload.intention ?? "",
    ]
  );
  return res.rows[0];
}
