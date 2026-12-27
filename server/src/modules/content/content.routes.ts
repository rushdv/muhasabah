import { Request, Response, Router } from "express";
import { AuthRequest, getCurrentUser } from "../../auth/deps";
import { query } from "../../db/database";
import {
  getDailyHadith,
  getHadithById,
  getHadithCategories,
  getHadithList,
} from "./hadeethenc.service";
import {
  QURAN_TRANSLATIONS,
  getAyahFromQuranEnc,
  getSurahFromQuranEnc,
} from "./quranenc.service";

const router: Router = Router();

// =========================
// Public QuranEnc Routes (Guest Mode friendly)
// =========================
router.get("/quran/translations", (_req: Request, res: Response) => {
  res.json({
    translations: QURAN_TRANSLATIONS,
    attribution: { name: "QuranEnc.com / IslamHouse.com", url: "https://quranenc.com" },
  });
});

router.get("/quran/surah/:surahNumber", async (req: Request, res: Response): Promise<void> => {
  try {
    const surahNumber = parseInt(req.params.surahNumber, 10);
    const translation = String(req.query.translation || "bengali_zakaria");
    const data = await getSurahFromQuranEnc(surahNumber, translation);
    res.json(data);
  } catch (error: any) {
    console.error("QuranEnc surah error:", error);
    res.status(502).json({ detail: error?.message || "Failed to load Surah from QuranEnc" });
  }
});

router.get("/quran/ayah/:surah/:ayah", async (req: Request, res: Response): Promise<void> => {
  try {
    const surah = parseInt(req.params.surah, 10);
    const ayah = parseInt(req.params.ayah, 10);
    const translation = String(req.query.translation || "bengali_zakaria");
    const data = await getAyahFromQuranEnc(surah, ayah, translation);
    res.json(data);
  } catch (error: any) {
    console.error("QuranEnc ayah error:", error);
    res.status(502).json({ detail: error?.message || "Failed to load Ayah from QuranEnc" });
  }
});

// =========================
// Public HadeethEnc Routes (Specific routes BEFORE /:id!)
// =========================
router.get("/hadith/categories", async (req: Request, res: Response): Promise<void> => {
  try {
    const lang = String(req.query.lang || "bn");
    const data = await getHadithCategories(lang);
    res.json(data);
  } catch (error: any) {
    console.error("HadeethEnc categories error:", error);
    res.status(502).json({ detail: error?.message || "Failed to load Hadith categories" });
  }
});

router.get("/hadith/list", async (req: Request, res: Response): Promise<void> => {
  try {
    const lang = String(req.query.lang || "bn");
    const categoryId = String(req.query.categoryId || "1");
    const page = Number(req.query.page || 1);
    const perPage = Number(req.query.perPage || 12);
    const data = await getHadithList(categoryId, lang, page, perPage);
    res.json(data);
  } catch (error: any) {
    console.error("HadeethEnc list error:", error);
    res.status(502).json({ detail: error?.message || "Failed to load Hadith list" });
  }
});

router.get("/hadith/daily", async (req: Request, res: Response): Promise<void> => {
  try {
    const lang = String(req.query.lang || "bn");
    const data = await getDailyHadith(lang);
    res.json(data);
  } catch (error: any) {
    console.error("HadeethEnc daily error:", error);
    res.status(502).json({ detail: error?.message || "Failed to load Daily Hadith" });
  }
});

router.get("/hadith/:id", async (req: Request, res: Response): Promise<void> => {
  try {
    const lang = String(req.query.lang || "bn");
    const data = await getHadithById(req.params.id, lang);
    res.json(data);
  } catch (error: any) {
    console.error("HadeethEnc detail error:", error);
    res.status(502).json({ detail: error?.message || "Failed to load Hadith detail" });
  }
});

// =========================
// Authenticated Quran Progress (Khatm + Hifz)
// =========================
router.get("/progress", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const result = await query("SELECT * FROM quran_progress WHERE user_id = $1", [userId]);
    if (result.rows.length === 0) {
      res.json({
        user_id: userId,
        current_surah: 1,
        current_ayah: 1,
        khatm_count: 0,
        daily_target_pages: 2,
        hifz_entries: [],
      });
      return;
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error("Get Quran progress error:", error);
    res.status(500).json({ detail: "Failed to load Quran progress" });
  }
});

router.put("/progress", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const currentSurah = Math.max(1, Math.min(114, Math.round(Number(req.body?.current_surah) || 1)));
    const currentAyah = Math.max(1, Math.min(286, Math.round(Number(req.body?.current_ayah) || 1)));
    const khatmCount = Math.max(0, Math.min(1000, Math.round(Number(req.body?.khatm_count) || 0)));
    const dailyTargetPages = Math.max(1, Math.min(100, Math.round(Number(req.body?.daily_target_pages) || 2)));
    const hifzEntries = Array.isArray(req.body?.hifz_entries) ? req.body.hifz_entries.slice(0, 500) : [];

    const result = await query(
      `INSERT INTO quran_progress (user_id, current_surah, current_ayah, khatm_count, daily_target_pages, hifz_entries, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id)
       DO UPDATE SET
         current_surah = EXCLUDED.current_surah,
         current_ayah = EXCLUDED.current_ayah,
         khatm_count = EXCLUDED.khatm_count,
         daily_target_pages = EXCLUDED.daily_target_pages,
         hifz_entries = EXCLUDED.hifz_entries,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [userId, currentSurah, currentAyah, khatmCount, dailyTargetPages, JSON.stringify(hifzEntries)]
    );
    res.json(result.rows[0]);
  } catch (error) {
    console.error("Save Quran progress error:", error);
    res.status(500).json({ detail: "Failed to save Quran progress" });
  }
});

// =========================
// Authenticated Saved Items / Bookmarks
// =========================
router.get("/saved", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const result = await query(
      "SELECT * FROM saved_items WHERE user_id = $1 ORDER BY created_at DESC",
      [userId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Get saved items error:", error);
    res.status(500).json({ detail: "Failed to load saved items" });
  }
});

router.post("/saved", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const itemType = ["ayah", "hadith", "dua"].includes(req.body?.item_type) ? req.body.item_type : "ayah";
    const itemKey = String(req.body?.item_key || "").trim().slice(0, 120);
    if (!itemKey) {
      res.status(400).json({ detail: "item_key is required" });
      return;
    }

    const result = await query(
      `INSERT INTO saved_items (user_id, item_type, item_key, title, arabic, translation, meta)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
       ON CONFLICT (user_id, item_type, item_key)
       DO UPDATE SET title = EXCLUDED.title, arabic = EXCLUDED.arabic, translation = EXCLUDED.translation, meta = EXCLUDED.meta
       RETURNING *`,
      [
        userId,
        itemType,
        itemKey,
        req.body?.title || null,
        req.body?.arabic || null,
        req.body?.translation || null,
        JSON.stringify(req.body?.meta || {}),
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Save item error:", error);
    res.status(500).json({ detail: "Failed to save item" });
  }
});

router.delete("/saved/:id", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      res.status(400).json({ detail: "Invalid id" });
      return;
    }
    const result = await query("DELETE FROM saved_items WHERE id = $1 AND user_id = $2 RETURNING id", [
      id,
      userId,
    ]);
    if (result.rows.length === 0) {
      res.status(404).json({ detail: "Saved item not found" });
      return;
    }
    res.status(204).send();
  } catch (error) {
    console.error("Delete saved item error:", error);
    res.status(500).json({ detail: "Failed to delete saved item" });
  }
});

export default router;
