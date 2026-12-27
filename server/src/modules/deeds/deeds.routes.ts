import { Request, Response, Router } from "express";
import { AuthRequest, getCurrentUser } from "../../auth/deps";
import {
  createCustomDeed,
  deleteDeed,
  getDayLedger,
  isValidDateKey,
  listUserDeeds,
  updateDeed,
  upsertDeedLog,
  upsertReflection,
} from "./deeds.service";

const router: Router = Router();

// List all deeds for current user (auto-seeds defaults on first access)
router.get("/", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const deeds = await listUserDeeds(userId);
    res.json(deeds);
  } catch (error) {
    console.error("List deeds error:", error);
    res.status(500).json({ detail: "Failed to load deeds" });
  }
});

// Create a custom deed
router.post("/", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const deed = await createCustomDeed(userId, req.body || {});
    res.status(201).json(deed);
  } catch (error: any) {
    res.status(400).json({ detail: error?.message || "Failed to create deed" });
  }
});

// Get full day ledger (deeds + logs + nightly reflection)
router.get("/day/:date", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const dateStr = req.params.date;
    if (!isValidDateKey(dateStr)) {
      res.status(400).json({ detail: "Invalid date format. Use YYYY-MM-DD" });
      return;
    }
    const ledger = await getDayLedger(userId, dateStr);
    res.json(ledger);
  } catch (error) {
    console.error("Get day ledger error:", error);
    res.status(500).json({ detail: "Failed to load day ledger" });
  }
});

// Upsert a deed log entry
router.put("/log", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const deedId = parseInt(req.body?.deed_id, 10);
    if (Number.isNaN(deedId)) {
      res.status(400).json({ detail: "Valid deed_id is required" });
      return;
    }
    const log = await upsertDeedLog(userId, {
      deed_id: deedId,
      log_date: String(req.body?.log_date || ""),
      status: String(req.body?.status || "open"),
      value: req.body?.value,
      note: req.body?.note,
    });
    if (!log) {
      res.status(404).json({ detail: "Deed not found" });
      return;
    }
    res.json(log);
  } catch (error: any) {
    res.status(400).json({ detail: error?.message || "Failed to save deed log" });
  }
});

// Upsert nightly Muhasaba reflection
router.put("/reflection", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const reflection = await upsertReflection(userId, {
      log_date: String(req.body?.log_date || ""),
      mood: req.body?.mood,
      energy: req.body?.energy,
      gratitude: req.body?.gratitude,
      istighfar: req.body?.istighfar,
      intention: req.body?.intention,
    });
    res.json(reflection);
  } catch (error: any) {
    res.status(400).json({ detail: error?.message || "Failed to save reflection" });
  }
});

// Update a deed
router.patch("/:id", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const deedId = parseInt(req.params.id, 10);
    if (Number.isNaN(deedId)) {
      res.status(400).json({ detail: "Invalid deed id" });
      return;
    }
    const updated = await updateDeed(userId, deedId, req.body || {});
    if (!updated) {
      res.status(404).json({ detail: "Deed not found" });
      return;
    }
    res.json(updated);
  } catch (error) {
    console.error("Update deed error:", error);
    res.status(500).json({ detail: "Failed to update deed" });
  }
});

// Delete a deed
router.delete("/:id", getCurrentUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).user!.id;
    const deedId = parseInt(req.params.id, 10);
    if (Number.isNaN(deedId)) {
      res.status(400).json({ detail: "Invalid deed id" });
      return;
    }
    const deleted = await deleteDeed(userId, deedId);
    if (!deleted) {
      res.status(404).json({ detail: "Deed not found" });
      return;
    }
    res.status(204).send();
  } catch (error) {
    console.error("Delete deed error:", error);
    res.status(500).json({ detail: "Failed to delete deed" });
  }
});

export default router;
