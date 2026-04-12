import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { db } from "../lib/db";
import { PENDING_DUO_COOKIE_NAME, PENDING_DUO_TTL_MS } from "./constants";
import { createSession, createSessionCookieDefinition, clearSessionCookieDefinition } from "./sessions";
import type { CookieDef } from "./sessions";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type PendingDuoStatus = "pending" | "approved" | "denied";

type PendingDuoState = {
  code: string;
  createdAt: Date;
  expiresAt: Date;
  status: PendingDuoStatus;
  studentId: string;
};

type SerializedPendingDuoState = {
  code: string;
  createdAt: string;
  expiresAt: string;
  status: PendingDuoStatus;
  studentId: string;
};

// ---------------------------------------------------------------------------
// HMAC signing
// ---------------------------------------------------------------------------

function getPendingDuoSecret() {
  const secret = process.env.SESSION_SECRET;

  if (!secret) {
    throw new Error("SESSION_SECRET is required for pending Duo signing.");
  }

  return secret;
}

function signValue(value: string) {
  return createHmac("sha256", getPendingDuoSecret())
    .update(value)
    .digest("base64url");
}

// ---------------------------------------------------------------------------
// Encode / decode
// ---------------------------------------------------------------------------

function encodePendingDuoState(state: PendingDuoState) {
  const serialized: SerializedPendingDuoState = {
    ...state,
    createdAt: state.createdAt.toISOString(),
    expiresAt: state.expiresAt.toISOString(),
  };

  const encodedPayload = Buffer.from(JSON.stringify(serialized)).toString(
    "base64url",
  );
  const signature = signValue(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

function parsePendingDuoState(value: string): PendingDuoState | null {
  const dotIndex = value.indexOf(".");

  if (dotIndex === -1) {
    return null;
  }

  const encodedPayload = value.slice(0, dotIndex);
  const signature = value.slice(dotIndex + 1);

  if (!encodedPayload || !signature) {
    return null;
  }

  const expectedSignature = signValue(encodedPayload);
  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (
    receivedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(receivedBuffer, expectedBuffer)
  ) {
    return null;
  }

  const parsedValue = JSON.parse(
    Buffer.from(encodedPayload, "base64url").toString("utf8"),
  ) as Partial<SerializedPendingDuoState>;

  if (
    typeof parsedValue.studentId !== "string" ||
    typeof parsedValue.code !== "string" ||
    (parsedValue.status !== "pending" &&
      parsedValue.status !== "approved" &&
      parsedValue.status !== "denied") ||
    typeof parsedValue.createdAt !== "string" ||
    typeof parsedValue.expiresAt !== "string"
  ) {
    return null;
  }

  return {
    studentId: parsedValue.studentId,
    code: parsedValue.code,
    status: parsedValue.status,
    createdAt: new Date(parsedValue.createdAt),
    expiresAt: new Date(parsedValue.expiresAt),
  };
}

// ---------------------------------------------------------------------------
// Cookie definition builders
// ---------------------------------------------------------------------------

function getPendingDuoCookieOptions(expiresAt: Date) {
  return {
    name: PENDING_DUO_COOKIE_NAME,
    value: "",
    expires: expiresAt,
    httpOnly: true as const,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };
}

export function clearPendingDuoCookieDefinition(): CookieDef {
  return {
    ...getPendingDuoCookieOptions(new Date(0)),
    maxAge: 0,
  };
}

function buildPendingDuoCookieDefinition(state: PendingDuoState): CookieDef {
  return {
    ...getPendingDuoCookieOptions(state.expiresAt),
    value: encodePendingDuoState(state),
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateSixDigitCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

function isPendingDuoStateExpired(state: PendingDuoState) {
  return state.expiresAt.getTime() <= Date.now();
}

// ---------------------------------------------------------------------------
// Public API (framework-agnostic — callers handle cookie I/O via req/res)
// ---------------------------------------------------------------------------

/**
 * Creates a new pending Duo state and returns the state + cookie definition.
 * The caller must apply the cookie definition to the response.
 */
export function createPendingDuoState(studentId: string): {
  state: PendingDuoState;
  cookieDef: CookieDef;
} {
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + PENDING_DUO_TTL_MS);
  const state: PendingDuoState = {
    studentId,
    code: generateSixDigitCode(),
    status: "pending",
    createdAt,
    expiresAt,
  };

  return {
    state,
    cookieDef: buildPendingDuoCookieDefinition(state),
  };
}

/**
 * Reads the pending duo state from a raw cookie value.
 * Returns null if the value is missing, invalid, or expired.
 */
export function readPendingDuoState(
  rawValue: string | undefined,
): PendingDuoState | null {
  if (!rawValue) {
    return null;
  }

  const state = parsePendingDuoState(rawValue);

  if (!state || isPendingDuoStateExpired(state)) {
    return null;
  }

  return state;
}

// ---------------------------------------------------------------------------
// finalizeApprovedDuo
// Accepts the raw pending duo cookie value.
// Validates state (pending OR approved), re-checks student, creates session.
// Returns cookie definitions for the caller to apply.
// ---------------------------------------------------------------------------

type FinalizeResult =
  | {
      ok: true;
      pendingDuoCookie: CookieDef;
      sessionCookie: CookieDef;
    }
  | {
      ok: false;
      clearCookieName: string;
    };

export async function finalizeApprovedDuo(
  rawCookieValue: string | undefined,
): Promise<FinalizeResult> {
  const state = readPendingDuoState(rawCookieValue);

  if (
    !state ||
    (state.status !== "pending" && state.status !== "approved")
  ) {
    return {
      ok: false,
      clearCookieName: PENDING_DUO_COOKIE_NAME,
    };
  }

  const student = await db.student.findUnique({
    where: {
      id: state.studentId,
    },
  });

  if (!student || student.status !== "active" || !student.duoEnabled) {
    return {
      ok: false,
      clearCookieName: PENDING_DUO_COOKIE_NAME,
    };
  }

  const session = await createSession(student.id);

  return {
    ok: true,
    pendingDuoCookie: clearPendingDuoCookieDefinition(),
    sessionCookie: createSessionCookieDefinition(
      session.token,
      session.expiresAt,
    ),
  };
}
