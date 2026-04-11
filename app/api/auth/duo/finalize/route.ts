import { NextResponse } from "next/server";
import { buildAuthErrorUrl } from "@/lib/auth/errors";
import {
  clearPendingDuoCookieDefinition,
  finalizeApprovedDuo,
} from "@/lib/auth/pending-duo";

export async function POST() {
  const result = await finalizeApprovedDuo();

  if (!result.ok) {
    const response = NextResponse.json(
      { redirectTo: buildAuthErrorUrl("authentication-failed") },
      { status: 401 },
    );

    if (result.clearCookieName) {
      response.cookies.set(clearPendingDuoCookieDefinition());
    }

    return response;
  }

  const response = NextResponse.json({
    ok: true,
    redirectTo: "/onboarding",
  });

  response.cookies.set(result.pendingDuoCookie);
  response.cookies.set(result.sessionCookie);

  return response;
}
