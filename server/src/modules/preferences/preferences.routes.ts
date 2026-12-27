import { Request, Response, Router } from "express";
import { AuthRequest, getCurrentUser } from "../../auth/deps";
import { query } from "../../db/database";

const router: Router = Router();

const DEFAULT_PREFS = {
  city_key: "dhaka",
  lat: 23.8103,
  lon: 90.4125,
  prayer_method: "karachi",
  hanafi_asr: true,
  hijri_offset: 0,
  excuse_active: false,
  show_ramadan_tab: true,
};

router.get("/", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const result = await query("SELECT * FROM user_preferences WHERE user_id = $1", [userId]);
    res.json(result.rows[0] || { user_id: userId, ...DEFAULT_PREFS });
  } catch (error) {
    console.error("Get preferences error:", error);
    res.status(500).json({ detail: "Failed to load preferences" });
  }
});

router.put("/", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const b = req.body || {};
    const cityKey = String(b.city_key || DEFAULT_PREFS.city_key).slice(0, 60);
    const lat = Number.isFinite(Number(b.lat)) ? Number(b.lat) : DEFAULT_PREFS.lat;
    const lon = Number.isFinite(Number(b.lon)) ? Number(b.lon) : DEFAULT_PREFS.lon;
    const prayerMethod = ["karachi", "mwl", "umm_al_qura", "egyptian", "north_america"].includes(b.prayer_method)
      ? b.prayer_method
      : DEFAULT_PREFS.prayer_method;
    const hanafiAsr = typeof b.hanafi_asr === "boolean" ? b.hanafi_asr : DEFAULT_PREFS.hanafi_asr;
    const hijriOffset = Math.max(-2, Math.min(2, Math.round(Number(b.hijri_offset) || 0)));
    const excuseActive = typeof b.excuse_active === "boolean" ? b.excuse_active : false;
    const showRamadanTab = typeof b.show_ramadan_tab === "boolean" ? b.show_ramadan_tab : true;

    const result = await query(
      `INSERT INTO user_preferences (user_id, city_key, lat, lon, prayer_method, hanafi_asr, hijri_offset, excuse_active, show_ramadan_tab, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id)
       DO UPDATE SET
         city_key = EXCLUDED.city_key,
         lat = EXCLUDED.lat,
         lon = EXCLUDED.lon,
         prayer_method = EXCLUDED.prayer_method,
         hanafi_asr = EXCLUDED.hanafi_asr,
         hijri_offset = EXCLUDED.hijri_offset,
         excuse_active = EXCLUDED.excuse_active,
         show_ramadan_tab = EXCLUDED.show_ramadan_tab,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [userId, cityKey, lat, lon, prayerMethod, hanafiAsr, hijriOffset, excuseActive, showRamadanTab]
    );
    res.json(result.rows[0]);
  } catch (error) {
    console.error("Update preferences error:", error);
    res.status(500).json({ detail: "Failed to save preferences" });
  }
});

export default router;
