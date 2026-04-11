import { redirect } from "next/navigation";
import { DuoClient } from "./DuoClient";
import { DUO_APPROVAL_DELAY_MS } from "@/lib/auth/constants";
import { buildAuthErrorUrl } from "@/lib/auth/errors";
import { getCurrentStudent } from "@/lib/auth/sessions";
import { readPendingDuoState } from "@/lib/auth/pending-duo";

export default async function DuoPage() {
  const student = await getCurrentStudent();

  if (student) {
    redirect(student.onboardingCompleted ? "/dashboard" : "/onboarding");
  }

  const pendingDuoState = await readPendingDuoState();

  if (!pendingDuoState || pendingDuoState.status === "denied") {
    redirect(buildAuthErrorUrl("authentication-failed"));
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-6 py-12">
      <DuoClient
        approvalDelayMs={DUO_APPROVAL_DELAY_MS}
        code={pendingDuoState.code}
      />
    </main>
  );
}
