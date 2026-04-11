import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { AUTH_COOKIE_NAME, SESSION_DURATION_MS } from "./constants";

function getSessionCookieOptions(expiresAt: Date) {
  return {
    name: AUTH_COOKIE_NAME,
    value: "",
    expires: expiresAt,
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };
}

export function generateSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createSessionCookieDefinition(token: string, expiresAt: Date) {
  return {
    ...getSessionCookieOptions(expiresAt),
    value: token,
  };
}

export function clearSessionCookieDefinition() {
  return {
    ...getSessionCookieOptions(new Date(0)),
    maxAge: 0,
  };
}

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

export const getCurrentStudent = cache(async () => {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!sessionCookie) {
    return null;
  }

  const sessionTokenHash = hashSessionToken(sessionCookie);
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
});

export async function logoutCurrentSession() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (sessionCookie) {
    const sessionTokenHash = hashSessionToken(sessionCookie);

    await db.session.deleteMany({
      where: {
        sessionTokenHash,
      },
    });
  }

  cookieStore.set(clearSessionCookieDefinition());
}
