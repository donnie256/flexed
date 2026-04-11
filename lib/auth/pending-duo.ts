import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { PENDING_DUO_COOKIE_NAME, PENDING_DUO_TTL_MS } from "./constants";
import { createSession, createSessionCookieDefinition } from "./sessions";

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
  const [encodedPayload, signature] = value.split(".");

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

function getPendingDuoCookieOptions(expiresAt: Date) {
  return {
    name: PENDING_DUO_COOKIE_NAME,
    value: "",
    expires: expiresAt,
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };
}

export function clearPendingDuoCookieDefinition() {
  return {
    ...getPendingDuoCookieOptions(new Date(0)),
    maxAge: 0,
  };
}

function createPendingDuoCookieDefinition(state: PendingDuoState) {
  return {
    ...getPendingDuoCookieOptions(state.expiresAt),
    value: encodePendingDuoState(state),
  };
}

function generateSixDigitCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

function isPendingDuoStateExpired(state: PendingDuoState) {
  return state.expiresAt.getTime() <= Date.now();
}

export async function createPendingDuoState(studentId: string) {
  const cookieStore = await cookies();
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + PENDING_DUO_TTL_MS);
  const state: PendingDuoState = {
    studentId,
    code: generateSixDigitCode(),
    status: "pending",
    createdAt,
    expiresAt,
  };

  cookieStore.set(createPendingDuoCookieDefinition(state));
  return state;
}

export async function readPendingDuoState() {
  const cookieStore = await cookies();
  const rawValue = cookieStore.get(PENDING_DUO_COOKIE_NAME)?.value;

  if (!rawValue) {
    return null;
  }

  const state = parsePendingDuoState(rawValue);

  if (!state || isPendingDuoStateExpired(state)) {
    return null;
  }

  return state;
}

export async function approvePendingDuoState() {
  const state = await readPendingDuoState();

  if (!state || state.status !== "pending") {
    return {
      ok: false as const,
      clearCookie: PENDING_DUO_COOKIE_NAME,
    };
  }

  const student = await db.student.findUnique({
    where: {
      id: state.studentId,
    },
  });

  if (!student || student.status !== "active" || !student.duoEnabled) {
    return {
      ok: false as const,
      clearCookie: PENDING_DUO_COOKIE_NAME,
    };
  }

  return {
    ok: true as const,
    cookie: createPendingDuoCookieDefinition({
      ...state,
      status: "approved",
    }),
  };
}

export async function finalizeApprovedDuo() {
  const state = await readPendingDuoState();

  if (
    !state ||
    (state.status !== "pending" && state.status !== "approved")
  ) {
    return {
      ok: false as const,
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
      ok: false as const,
      clearCookieName: PENDING_DUO_COOKIE_NAME,
    };
  }

  const session = await createSession(student.id);

  return {
    ok: true as const,
    pendingDuoCookie: clearPendingDuoCookieDefinition(),
    sessionCookie: createSessionCookieDefinition(
      session.token,
      session.expiresAt,
    ),
  };
}
