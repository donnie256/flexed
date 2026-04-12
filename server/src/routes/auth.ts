import { Router } from "express";
import { AUTH_COOKIE_NAME, DUO_APPROVAL_DELAY_MS, PENDING_DUO_COOKIE_NAME } from "../auth/constants";
import { buildAuthErrorUrl } from "../auth/errors";
import {
  createPendingDuoState,
  finalizeApprovedDuo,
  readPendingDuoState,
} from "../auth/pending-duo";
import {
  clearSessionCookieDefinition,
  deleteSession,
  getCurrentStudent,
} from "../auth/sessions";
import { validateLoginRequest } from "../auth/students";
import { applyCookieDef } from "../lib/cookies";

export const authRouter = Router();

// ---------------------------------------------------------------------------
// POST /api/auth/login
// Validates school + email, creates pending Duo state, sets cookie.
// ---------------------------------------------------------------------------

authRouter.post("/login", async (req, res) => {
  const { schoolName, email } = req.body as {
    schoolName?: string;
    email?: string;
  };

  if (typeof schoolName !== "string" || typeof email !== "string") {
    res.status(400).json({
      ok: false,
      redirectTo: buildAuthErrorUrl("authentication-failed"),
    });
    return;
  }

  const result = await validateLoginRequest({ schoolName, email });

  if (!result.ok) {
    res.status(400).json({
      ok: false,
      redirectTo: buildAuthErrorUrl(result.errorCode),
    });
    return;
  }

  const { cookieDef } = createPendingDuoState(result.student.id);
  applyCookieDef(res, cookieDef);

  res.json({ ok: true, redirectTo: "/duo" });
});

// ---------------------------------------------------------------------------
// GET /api/auth/duo/pending
// Returns the pending duo code so the client can display it.
// The flexed_pending_duo cookie is httpOnly so the client cannot read it.
// ---------------------------------------------------------------------------

authRouter.get("/duo/pending", (req, res) => {
  const rawCookie = req.cookies[PENDING_DUO_COOKIE_NAME] as string | undefined;
  const state = readPendingDuoState(rawCookie);

  if (!state || state.status === "denied") {
    res
      .status(401)
      .json({ redirectTo: buildAuthErrorUrl("authentication-failed") });
    return;
  }

  res.json({
    code: state.code,
    approvalDelayMs: DUO_APPROVAL_DELAY_MS,
  });
});

// ---------------------------------------------------------------------------
// POST /api/auth/duo/finalize
// Validates pending Duo cookie, creates real session, sets session cookie.
// ---------------------------------------------------------------------------

authRouter.post("/duo/finalize", async (req, res) => {
  const rawCookie = req.cookies[PENDING_DUO_COOKIE_NAME] as string | undefined;
  const result = await finalizeApprovedDuo(rawCookie);

  if (!result.ok) {
    // Clear the bad pending duo cookie if present
    res.clearCookie(PENDING_DUO_COOKIE_NAME, { path: "/" });
    res.status(401).json({
      redirectTo: buildAuthErrorUrl("authentication-failed"),
    });
    return;
  }

  applyCookieDef(res, result.pendingDuoCookie);
  applyCookieDef(res, result.sessionCookie);

  res.json({ ok: true, redirectTo: "/onboarding" });
});

// ---------------------------------------------------------------------------
// POST /api/auth/logout
// Deletes DB session row, clears session cookie.
// ---------------------------------------------------------------------------

authRouter.post("/logout", async (req, res) => {
  const rawToken = req.cookies[AUTH_COOKIE_NAME] as string | undefined;
  await deleteSession(rawToken);
  applyCookieDef(res, clearSessionCookieDefinition());
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// GET /api/auth/me
// Returns the current student or null. Used by the client to bootstrap auth
// state on page load and after navigation.
// ---------------------------------------------------------------------------

authRouter.get("/me", async (req, res) => {
  const rawToken = req.cookies[AUTH_COOKIE_NAME] as string | undefined;
  const student = await getCurrentStudent(rawToken);
  res.json({ student });
});
