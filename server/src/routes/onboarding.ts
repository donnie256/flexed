import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth";
import {
  completeStudentOnboarding,
  saveStudentPin,
} from "../auth/onboarding";

export const onboardingRouter = Router();

// All onboarding routes require a valid session.
onboardingRouter.use(requireAuth);

// ---------------------------------------------------------------------------
// POST /api/onboarding/pin
// Receives the raw 4-digit PIN, hashes it server-side with bcrypt, stores it.
// Body: { pin: string }
// ---------------------------------------------------------------------------

onboardingRouter.post("/pin", async (req, res) => {
  const student = res.locals.student as { id: string };
  const { pin } = req.body as { pin?: string };

  if (typeof pin !== "string" || !/^\d{4}$/.test(pin)) {
    res.status(400).json({ error: "pin must be a 4-digit string." });
    return;
  }

  try {
    await saveStudentPin({ pin, studentId: student.id });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Failed to save PIN." });
  }
});

// ---------------------------------------------------------------------------
// POST /api/onboarding/complete
// Sets onboardingCompleted = true and saves sending limit.
// Body: { sendingLimit: number | null }
// ---------------------------------------------------------------------------

onboardingRouter.post("/complete", async (req, res) => {
  const student = res.locals.student as { id: string };
  const { sendingLimit } = req.body as { sendingLimit?: number | null };

  const resolvedLimit =
    sendingLimit === null || sendingLimit === undefined
      ? null
      : Number(sendingLimit);

  if (resolvedLimit !== null && !Number.isFinite(resolvedLimit)) {
    res.status(400).json({ error: "sendingLimit must be a number or null." });
    return;
  }

  try {
    await completeStudentOnboarding({
      sendingLimit: resolvedLimit,
      studentId: student.id,
    });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Failed to save onboarding details." });
  }
});
