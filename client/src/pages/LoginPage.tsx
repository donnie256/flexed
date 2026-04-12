import { useEffect, useState } from "react";
import { MobileLayout } from "../components/layout/MobileLayout";
import { LoginForm } from "../components/LoginForm";
import { LoadingScreen } from "../components/ui/LoadingScreen";
import { PageIntro } from "../components/ui/PageIntro";
import { SurfaceCard } from "../components/ui/SurfaceCard";
import { api } from "../lib/api";

type SchoolOption = {
  domainExample: string;
  name: string;
};

export function LoginPage() {
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [schoolsLoading, setSchoolsLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ schools: SchoolOption[] }>("/api/schools/us")
      .then((data) => setSchools(data.schools))
      .catch(console.error)
      .finally(() => setSchoolsLoading(false));
  }, []);

  if (schoolsLoading) {
    return <LoadingScreen variant="form" />;
  }

  return (
    <MobileLayout>
      <div className="mx-auto flex min-h-[calc(100dvh-13rem)] w-full max-w-lg items-center px-4 pb-6 pt-8 sm:px-6">
        <SurfaceCard className="w-full space-y-5 p-5 sm:p-6">
          <PageIntro
            eyebrow="Welcome"
            title="Sign in to FLEXED"
          />

          <div className="h-px bg-border/30" />

          <LoginForm schools={schools} />
        </SurfaceCard>
      </div>
    </MobileLayout>
  );
}
