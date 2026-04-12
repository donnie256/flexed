import bcrypt from "bcryptjs";
import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth";
import { db } from "../lib/db";

const BCRYPT_ROUNDS = 12;
const PIN_PATTERN = /^\d{4}$/;
const MIN_LIMIT = 10;
const MAX_LIMIT = 5000;

export const profileRouter = Router();
profileRouter.use(requireAuth);

// ---------------------------------------------------------------------------
// POST /api/profile/pin
// Changes the student's transaction PIN.
// Called after mock Duo verification on the Change PIN page.
// Body: { pin: string }
// ---------------------------------------------------------------------------

profileRouter.post("/pin", async (req, res) => {
  const student = res.locals.student as { id: string };
  const { pin } = req.body as { pin?: string };

  if (typeof pin !== "string" || !PIN_PATTERN.test(pin)) {
    res.status(400).json({ error: "pin must be a 4-digit number." });
    return;
  }

  try {
    const pinHash = await bcrypt.hash(pin, BCRYPT_ROUNDS);
    await db.student.update({ where: { id: student.id }, data: { pinHash } });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Failed to update PIN." });
  }
});

// ---------------------------------------------------------------------------
// POST /api/profile/spending-limit
// Updates daily (required), weekly and monthly (optional) spending limits.
// Requires PIN verification.
// Body: { pin: string, daily: number, weekly?: number | null, monthly?: number | null }
// ---------------------------------------------------------------------------

profileRouter.post("/spending-limit", async (req, res) => {
  const student = res.locals.student as { id: string };
  const { pin, daily, weekly, monthly } = req.body as {
    pin?: string;
    daily?: number;
    weekly?: number | null;
    monthly?: number | null;
  };

  // PIN validation
  if (typeof pin !== "string" || !PIN_PATTERN.test(pin)) {
    res.status(400).json({ error: "pin must be a 4-digit number." });
    return;
  }

  // Daily is required
  const resolvedDaily = typeof daily === "number" ? daily : null;
  if (
    resolvedDaily === null ||
    !Number.isFinite(resolvedDaily) ||
    resolvedDaily < MIN_LIMIT ||
    resolvedDaily > MAX_LIMIT
  ) {
    res.status(400).json({
      error: `Daily spending limit is required and must be between $${MIN_LIMIT} and $${MAX_LIMIT}.`,
    });
    return;
  }

  // Weekly is optional
  const resolvedWeekly =
    weekly === null || weekly === undefined ? null : Number(weekly);
  if (
    resolvedWeekly !== null &&
    (!Number.isFinite(resolvedWeekly) ||
      resolvedWeekly < MIN_LIMIT ||
      resolvedWeekly > MAX_LIMIT)
  ) {
    res.status(400).json({
      error: `Weekly limit must be between $${MIN_LIMIT} and $${MAX_LIMIT}.`,
    });
    return;
  }

  // Monthly is optional
  const resolvedMonthly =
    monthly === null || monthly === undefined ? null : Number(monthly);
  if (
    resolvedMonthly !== null &&
    (!Number.isFinite(resolvedMonthly) ||
      resolvedMonthly < MIN_LIMIT ||
      resolvedMonthly > MAX_LIMIT)
  ) {
    res.status(400).json({
      error: `Monthly limit must be between $${MIN_LIMIT} and $${MAX_LIMIT}.`,
    });
    return;
  }

  try {
    const dbStudent = await db.student.findUnique({
      where: { id: student.id },
      select: { pinHash: true },
    });

    if (!dbStudent?.pinHash) {
      res.status(400).json({ error: "No PIN is set. Please complete onboarding first." });
      return;
    }

    const pinMatches = await bcrypt.compare(pin, dbStudent.pinHash);
    if (!pinMatches) {
      res.status(401).json({ error: "Incorrect PIN." });
      return;
    }

    await db.student.update({
      where: { id: student.id },
      data: {
        sendingLimit: resolvedDaily,
        weeklyLimit: resolvedWeekly,
        monthlyLimit: resolvedMonthly,
      },
    });

    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Failed to update spending limits." });
  }
});
