import { Request, Response, Router } from "express";
import { AuthRequest, getCurrentUser } from "../../auth/deps";
import { query } from "../../db/database";
import { ensureUserDeeds } from "../deeds/deeds.service";

const router: Router = Router();
const QADA_TYPES = ["fajr", "dhuhr", "asr", "maghrib", "isha", "witr", "fast"];

function formatDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Insights summary (heatmap, streaks, category consistency, achievements, recent reflections)
router.get("/summary", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const days = Math.max(7, Math.min(180, parseInt(String(req.query.days || "90"), 10) || 90));

    await ensureUserDeeds(userId);

    const endDate = new Date();
    const startDate = new Date(endDate);
    startDate.setUTCDate(startDate.getUTCDate() - (days - 1));
    const startKey = formatDateKey(startDate);
    const endKey = formatDateKey(endDate);

    const [deedsRes, logsRes, reflectionsRes] = await Promise.all([
      query("SELECT id, slug, category, is_active, schedule_rule FROM deeds WHERE user_id = $1", [userId]),
      query(
        `SELECT deed_id, TO_CHAR(log_date, 'YYYY-MM-DD') AS log_date, status, value
         FROM deed_logs
         WHERE user_id = $1 AND log_date >= $2::date AND log_date <= $3::date`,
        [userId, startKey, endKey]
      ),
      query(
        `SELECT TO_CHAR(log_date, 'YYYY-MM-DD') AS log_date, mood, energy, gratitude, istighfar, intention
         FROM daily_reflections
         WHERE user_id = $1
         ORDER BY log_date DESC
         LIMIT 10`,
        [userId]
      ),
    ]);

    const activeDeeds = deedsRes.rows.filter((d: any) => d.is_active && d.schedule_rule === "daily");
    const deedMap = new Map<number, any>(deedsRes.rows.map((d: any) => [d.id, d]));
    const totalDaily = Math.max(1, activeDeeds.length);

    const logsByDate = new Map<string, any[]>();
    for (const log of logsRes.rows) {
      const arr = logsByDate.get(log.log_date) || [];
      arr.push(log);
      logsByDate.set(log.log_date, arr);
    }

    const heatmap: Array<{ date: string; completed: number; total: number; pct: number }> = [];
    let totalActiveDays = 0;
    let totalCompletedLogs = 0;
    let salahCompletedCount = 0;
    let quranCompletedCount = 0;

    // Category stats for last 30 days
    const last30Start = new Date(endDate);
    last30Start.setUTCDate(last30Start.getUTCDate() - 29);
    const last30Key = formatDateKey(last30Start);

    const categoryTotals: Record<string, { completed: number; possible: number }> = {
      prayers: { completed: 0, possible: 0 },
      sunnah: { completed: 0, possible: 0 },
      tazkiyah: { completed: 0, possible: 0 },
      custom: { completed: 0, possible: 0 },
    };

    for (const deed of activeDeeds) {
      const cat = categoryTotals[deed.category] ? deed.category : "custom";
      categoryTotals[cat].possible += 30;
    }

    for (let i = 0; i < days; i++) {
      const cursor = new Date(startDate);
      cursor.setUTCDate(startDate.getUTCDate() + i);
      const dk = formatDateKey(cursor);
      const dayLogs = logsByDate.get(dk) || [];

      let completed = 0;
      for (const l of dayLogs) {
        if (l.status === "done" || l.status === "excused") {
          completed += 1;
          totalCompletedLogs += 1;
          const deed = deedMap.get(l.deed_id);
          if (deed) {
            if (deed.category === "prayers") salahCompletedCount += 1;
            if (deed.slug === "quran_reading") quranCompletedCount += 1;
            if (dk >= last30Key) {
              const cat = categoryTotals[deed.category] ? deed.category : "custom";
              categoryTotals[cat].completed += 1;
            }
          }
        } else if (l.status === "partial") {
          completed += 0.5;
        }
      }

      if (completed > 0) totalActiveDays += 1;
      const pct = Math.min(100, Math.round((completed / totalDaily) * 100));
      heatmap.push({ date: dk, completed: Math.round(completed * 10) / 10, total: totalDaily, pct });
    }

    // Compute streaks
    let longest = 0;
    let run = 0;
    for (const h of heatmap) {
      if (h.completed > 0) {
        run += 1;
        if (run > longest) longest = run;
      } else {
        run = 0;
      }
    }

    let current = 0;
    for (let i = heatmap.length - 1; i >= 0; i--) {
      if (heatmap[i].completed > 0) {
        current += 1;
      } else if (i === heatmap.length - 1) {
        // Allow today to still be in progress
        continue;
      } else {
        break;
      }
    }

    const last30Heatmap = heatmap.slice(-30);
    const avg30Pct = last30Heatmap.length
      ? Math.round(last30Heatmap.reduce((sum, d) => sum + d.pct, 0) / last30Heatmap.length)
      : 0;

    const categoryBreakdown = Object.entries(categoryTotals).map(([category, stats]) => ({
      category,
      completed: stats.completed,
      total: stats.possible,
      pct: stats.possible > 0 ? Math.min(100, Math.round((stats.completed / stats.possible) * 100)) : 0,
    }));

    const reflectionCount = reflectionsRes.rows.length;
    const achievements = [
      {
        id: "first_step",
        title_en: "First Step",
        title_bn: "প্রথম পদক্ষেপ",
        desc_en: "Complete your first deed log",
        desc_bn: "প্রথম আমল সম্পন্ন করুন",
        progress: Math.min(1, totalCompletedLogs),
        target: 1,
        unlocked: totalCompletedLogs >= 1,
      },
      {
        id: "streak_7",
        title_en: "7-Day Consistency",
        title_bn: "৭ দিনের ধারাবাহিকতা",
        desc_en: "Stay active for 7 consecutive days",
        desc_bn: "টানা ৭ দিন সক্রিয় থাকুন",
        progress: Math.min(7, longest),
        target: 7,
        unlocked: longest >= 7,
      },
      {
        id: "streak_30",
        title_en: "30-Day Steadfast",
        title_bn: "৩০ দিনের ইস্তিকামাত",
        desc_en: "Reach a 30-day streak",
        desc_bn: "টানা ৩০ দিনের স্ট্রিক অর্জন করুন",
        progress: Math.min(30, longest),
        target: 30,
        unlocked: longest >= 30,
      },
      {
        id: "salah_guardian",
        title_en: "Salah Guardian",
        title_bn: "সালাত রক্ষাকারী",
        desc_en: "Log 25 obligatory prayers",
        desc_bn: "২৫ ওয়াক্ত ফরজ সালাত লগ করুন",
        progress: Math.min(25, salahCompletedCount),
        target: 25,
        unlocked: salahCompletedCount >= 25,
      },
      {
        id: "quran_companion",
        title_en: "Quran Companion",
        title_bn: "কুরআনের সাথী",
        desc_en: "Complete 10 Quran sessions",
        desc_bn: "১০ দিন কুরআন তিলাওয়াত করুন",
        progress: Math.min(10, quranCompletedCount),
        target: 10,
        unlocked: quranCompletedCount >= 10,
      },
      {
        id: "nightly_reflector",
        title_en: "Nightly Muhasaba",
        title_bn: "রাতের মুহাসাবাহ",
        desc_en: "Write 5 nightly reflections",
        desc_bn: "৫টি রাতের মুহাসাবাহ লিখুন",
        progress: Math.min(5, reflectionCount),
        target: 5,
        unlocked: reflectionCount >= 5,
      },
    ];

    res.json({
      days,
      heatmap,
      streak: {
        current,
        longest,
        totalActiveDays,
        avg30Pct,
      },
      categoryBreakdown,
      achievements,
      recentReflections: reflectionsRes.rows,
    });
  } catch (error) {
    console.error("Insights summary error:", error);
    res.status(500).json({ detail: "Failed to compute insights" });
  }
});

// Get Qada ledger
router.get("/qada", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const result = await query("SELECT qada_type, count FROM qada_ledger WHERE user_id = $1", [userId]);
    const counts: Record<string, number> = {};
    for (const t of QADA_TYPES) counts[t] = 0;
    for (const row of result.rows) {
      counts[row.qada_type] = Number(row.count) || 0;
    }
    res.json(counts);
  } catch (error) {
    console.error("Get qada error:", error);
    res.status(500).json({ detail: "Failed to load qada ledger" });
  }
});

// Update Qada ledger
router.put("/qada", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const qadaType = String(req.body?.qada_type || "");
    if (!QADA_TYPES.includes(qadaType)) {
      res.status(400).json({ detail: "Invalid qada_type" });
      return;
    }
    const count = Math.max(0, Math.min(50000, Math.round(Number(req.body?.count) || 0)));
    await query(
      `INSERT INTO qada_ledger (user_id, qada_type, count, updated_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id, qada_type)
       DO UPDATE SET count = EXCLUDED.count, updated_at = CURRENT_TIMESTAMP`,
      [userId, qadaType, count]
    );
    res.json({ qada_type: qadaType, count });
  } catch (error) {
    console.error("Update qada error:", error);
    res.status(500).json({ detail: "Failed to update qada ledger" });
  }
});

export default router;
