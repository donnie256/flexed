"use server";

import { redirect } from "next/navigation";
import { getCurrentStudent } from "@/lib/auth/sessions";
import {
  completeStudentOnboarding,
  saveStudentPin,
} from "@/lib/auth/onboarding";

export async function savePinAction(pinHash: string): Promise<void> {
  const student = await getCurrentStudent();

  if (!student) {
    throw new Error("Not authenticated.");
  }

  await saveStudentPin({
    pinHash,
    studentId: student.id,
  });
}

export async function completeOnboardingAction(
  sendingLimit: number | null,
): Promise<{ error: string } | void> {
  const student = await getCurrentStudent();

  if (!student) {
    throw new Error("Not authenticated.");
  }

  try {
    await completeStudentOnboarding({
      sendingLimit,
      studentId: student.id,
    });
  } catch {
    return {
      error: "Failed to save onboarding details.",
    };
  }

  redirect("/dashboard");
}
