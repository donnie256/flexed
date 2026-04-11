import { redirect } from "next/navigation";
import { OnboardingFlow } from "./OnboardingFlow";
import { getCurrentStudent } from "@/lib/auth/sessions";

export default async function OnboardingPage() {
  const student = await getCurrentStudent();

  if (!student) {
    redirect("/login");
  }

  if (student.onboardingCompleted) {
    redirect("/dashboard");
  }

  return <OnboardingFlow />;
}
