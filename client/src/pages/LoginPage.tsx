import { useEffect, useState } from "react";
import { MobileLayout } from "../components/layout/MobileLayout";
import { LoginForm } from "../components/LoginForm";
import { PageIntro } from "../components/ui/PageIntro";
import { SurfaceCard } from "../components/ui/SurfaceCard";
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
    <MobileLayout>
      <div className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 pb-6 pt-8 sm:px-6">
        <PageIntro
          eyebrow="Welcome"
          title="Sign in to FLEXED"
          description="Select your university and enter your campus email to get started."
        />
        <SurfaceCard>
          <LoginForm schools={schools} />
        </SurfaceCard>
      </div>
    </MobileLayout>
  );
}
