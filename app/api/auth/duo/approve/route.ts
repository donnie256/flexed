import { NextResponse } from "next/server";
import { buildAuthErrorUrl } from "@/lib/auth/errors";
import {
  approvePendingDuoState,
  clearPendingDuoCookieDefinition,
} from "@/lib/auth/pending-duo";

export async function POST() {
  const result = await approvePendingDuoState();

  if (!result.ok) {
    const response = NextResponse.json(
      { redirectTo: buildAuthErrorUrl("authentication-failed") },
      { status: 401 },
    );

    if (result.clearCookie) {
      response.cookies.set(clearPendingDuoCookieDefinition());
    }

    return response;
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(result.cookie);
  return response;
}
