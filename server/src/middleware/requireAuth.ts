import type { Request, Response, NextFunction } from "express";
import { getCurrentStudent } from "../auth/sessions";
import { AUTH_COOKIE_NAME } from "../auth/constants";

/**
 * Middleware that validates the session cookie and attaches the student to
 * res.locals.student. Returns 401 if the session is missing or invalid.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const rawToken = req.cookies[AUTH_COOKIE_NAME] as string | undefined;
  const student = await getCurrentStudent(rawToken);

  if (!student) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  res.locals.student = student;
  next();
}
