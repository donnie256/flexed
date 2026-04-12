import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DuoClient } from "../components/DuoClient";
import { LoadingScreen } from "../components/ui/LoadingScreen";
import { MobileLayout } from "../components/layout/MobileLayout";
import { PageIntro } from "../components/ui/PageIntro";
import { api, ApiError } from "../lib/api";

type PendingDuoState = {
  code: string;
  approvalDelayMs: number;
};

type PageState =
  | { status: "loading" }
  | { status: "ready"; data: PendingDuoState }
  | { status: "error" };

export function DuoPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<PageState>({ status: "loading" });

  useEffect(() => {
    api
      .get<PendingDuoState>("/api/auth/duo/pending")
      .then((data) => setState({ status: "ready", data }))
      .catch((err) => {
        if (err instanceof ApiError) {
          try {
            const body = JSON.parse(err.message) as { redirectTo?: string };

            if (body.redirectTo) {
              navigate(body.redirectTo, { replace: true });
              return;
            }
          } catch {
            // Ignore parse error
          }
        }

        navigate("/auth/error?code=authentication-failed", { replace: true });
      });
  }, [navigate]);

  if (state.status === "loading") {
    return <LoadingScreen variant="content" />;
  }

  if (state.status === "error") {
    return <LoadingScreen variant="content" />;
  }

  return (
    <MobileLayout>
      <div className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 pb-6 pt-8 sm:px-6">
        <PageIntro
          eyebrow="Authentication"
          title="Verify your identity"
          description="Check your device for a Duo push notification. You'll be redirected once verified."
        />
        <DuoClient
          approvalDelayMs={state.data.approvalDelayMs}
          code={state.data.code}
        />
      </div>
    </MobileLayout>
  );
}
