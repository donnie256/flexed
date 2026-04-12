import { useEffect, useState } from "react";
import { LoginForm } from "../components/LoginForm";
import { api } from "../lib/api";

type SchoolOption = {
  domainExample: string;
  name: string;
};

export function LoginPage() {
  const [schools, setSchools] = useState<SchoolOption[]>([]);

  useEffect(() => {
    api
      .get<{ schools: SchoolOption[] }>("/api/schools/us")
      .then((data) => setSchools(data.schools))
      .catch(console.error);
  }, []);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-6 py-12">
      <section className="space-y-6 rounded-lg border border-slate-200 bg-white p-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-slate-950">
            FLEXED Login
          </h1>
          <p className="text-sm text-slate-600">
            Start typing to select a US college from the Hipo dataset, then
            enter your university email to start the demo auth flow.
          </p>
        </div>

        <LoginForm schools={schools} />
      </section>
    </main>
  );
}
