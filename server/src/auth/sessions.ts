import { createHash, randomBytes } from "node:crypto";
import { db } from "../lib/db";
import { AUTH_COOKIE_NAME, SESSION_DURATION_MS } from "./constants";

// ---------------------------------------------------------------------------
// Cookie definition shape (framework-agnostic)
// ---------------------------------------------------------------------------

export type CookieDef = {
  name: string;
  value: string;
  httpOnly: boolean;
  path: string;
  sameSite: "lax" | "strict" | "none";
  secure: boolean;
  expires: Date;
  maxAge?: number;
};

// ---------------------------------------------------------------------------
// Token helpers
// ---------------------------------------------------------------------------

export function generateSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// ---------------------------------------------------------------------------
// Cookie definition builders
// ---------------------------------------------------------------------------

function getSessionCookieOptions(expiresAt: Date) {
  return {
    name: AUTH_COOKIE_NAME,
    value: "",
    expires: expiresAt,
    httpOnly: true as const,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };
}

export function createSessionCookieDefinition(
  token: string,
  expiresAt: Date,
): CookieDef {
  return {
    ...getSessionCookieOptions(expiresAt),
    value: token,
  };
}

export function clearSessionCookieDefinition(): CookieDef {
  return {
    ...getSessionCookieOptions(new Date(0)),
    maxAge: 0,
  };
}

// ---------------------------------------------------------------------------
// Session creation
// ---------------------------------------------------------------------------

export async function createSession(studentId: string) {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await db.session.create({
    data: {
      studentId,
      sessionTokenHash: tokenHash,
      expiresAt,
    },
  });

  return {
    expiresAt,
    token,
  };
}

// ---------------------------------------------------------------------------
// getCurrentStudent — accepts the raw cookie value from req.cookies
// Replaces the Next.js cookies()/cache() version.
// ---------------------------------------------------------------------------

export async function getCurrentStudent(rawSessionToken: string | undefined) {
  if (!rawSessionToken) {
    return null;
  }

  const sessionTokenHash = hashSessionToken(rawSessionToken);
  const session = await db.session.findUnique({
    where: {
      sessionTokenHash,
    },
    include: {
      student: true,
    },
  });

  if (!session) {
    return null;
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    await db.session.delete({
      where: {
        id: session.id,
      },
    });
    return null;
  }

  return {
    ...session.student,
    flexBalance: Number(session.student.flexBalance),
    sendingLimit:
      session.student.sendingLimit === null
        ? null
        : Number(session.student.sendingLimit),
  };
}

// ---------------------------------------------------------------------------
// Logout — accepts the raw cookie value, deletes the DB row
// ---------------------------------------------------------------------------

export async function deleteSession(rawSessionToken: string | undefined) {
  if (!rawSessionToken) {
    return;
  }

  const sessionTokenHash = hashSessionToken(rawSessionToken);

  await db.session.deleteMany({
    where: {
      sessionTokenHash,
    },
  });
}
