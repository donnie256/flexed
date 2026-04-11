import { NextResponse } from "next/server";
import { buildAuthErrorUrl } from "@/lib/auth/errors";
import { clearPendingDuoCookieDefinition } from "@/lib/auth/pending-duo";

export async function POST() {
  const response = NextResponse.json({
    redirectTo: buildAuthErrorUrl("authentication-failed"),
  });

  response.cookies.set(clearPendingDuoCookieDefinition());

  return response;
}
