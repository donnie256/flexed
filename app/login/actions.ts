"use server";

import { redirect } from "next/navigation";
import { buildAuthErrorUrl } from "@/lib/auth/errors";
import { createPendingDuoState } from "@/lib/auth/pending-duo";
import { validateLoginRequest } from "@/lib/auth/students";

export async function startLoginAction(formData: FormData) {
  const schoolName = String(formData.get("schoolName") ?? "");
  const email = String(formData.get("email") ?? "");

  const result = await validateLoginRequest({ schoolName, email });

  if (!result.ok) {
    redirect(buildAuthErrorUrl(result.errorCode));
  }

  await createPendingDuoState(result.student.id);

  redirect("/duo");
}
