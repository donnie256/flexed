import { redirect } from "next/navigation";
import { getCurrentStudent } from "@/lib/auth/sessions";

export default async function HomePage() {
  const student = await getCurrentStudent();

  if (!student) {
    redirect("/login");
  }

  redirect(student.onboardingCompleted ? "/dashboard" : "/onboarding");
}
