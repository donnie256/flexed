import { redirect } from "next/navigation";
import { LoginForm } from "./LoginForm";
import { getSchoolEmailExample, getUSUniversities } from "@/lib/auth/schools";
import { getCurrentStudent } from "@/lib/auth/sessions";

export default async function LoginPage() {
  const student = await getCurrentStudent();

  if (student) {
    redirect(student.onboardingCompleted ? "/dashboard" : "/onboarding");
  }

  const schools = getUSUniversities().map((school) => ({
    domainExample: getSchoolEmailExample(school.name),
    name: school.name,
  }));

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-6 py-12">
      <section className="space-y-6 rounded-lg border border-slate-200 bg-white p-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-slate-950">
            FLEXED Login
          </h1>
          <p className="text-sm text-slate-600">
            Testing UI only. Start typing to select a US college from the Hipo
            dataset, then enter your university email to start the demo auth
            flow.
          </p>
        </div>

        <LoginForm schools={schools} />
      </section>
    </main>
  );
}
