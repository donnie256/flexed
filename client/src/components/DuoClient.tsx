import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { SurfaceCard } from "./ui/SurfaceCard";

type DuoClientProps = {
  approvalDelayMs: number;
  code: string;
};

type UiState = "pending" | "finalizing";

type DuoApiResponse = {
  ok?: boolean;
  redirectTo?: string;
};

async function postJson(url: string): Promise<Response> {
  return fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
  });
}

export function DuoClient({ approvalDelayMs, code }: DuoClientProps) {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [uiState, setUiState] = useState<UiState>("pending");
  const finalizingRef = useRef(false);

  useEffect(() => {
    if (finalizingRef.current) {
      return;
    }

    const timer = window.setTimeout(() => {
      finalizingRef.current = true;
      setUiState("finalizing");

      void (async () => {
        const response = await postJson("/api/auth/duo/finalize");
        const payload = (await response.json()) as DuoApiResponse;

        if (!response.ok || !payload.redirectTo) {
          navigate("/auth/error?code=authentication-failed", { replace: true });
          return;
        }

        await refresh();
        navigate(payload.redirectTo, { replace: true });
      })();
    }, approvalDelayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [approvalDelayMs, navigate, refresh]);

  return (
    <SurfaceCard className="w-full">
      <div className="flex flex-col items-center gap-5 py-2">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Shield className="h-8 w-8 text-primary" />
        </div>

        <div className="text-center">
          <p className="text-lg font-bold text-foreground">
            Duo Authentication
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {uiState === "finalizing"
              ? "Completing sign in..."
              : "Use the code below to verify. You'll be redirected automatically."}
          </p>
        </div>

        {uiState === "finalizing" ? (
          <div className="flex w-full flex-col items-center gap-3 rounded-xl bg-primary/8 px-4 py-5 text-center">
            <div className="h-2 w-full overflow-hidden rounded-full bg-primary/20">
              <div className="h-full animate-pulse rounded-full bg-primary" />
            </div>
            <p className="text-sm font-semibold text-primary">Redirecting...</p>
          </div>
        ) : (
          <div className="w-full rounded-xl bg-background/60 px-4 py-5 text-center">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Verification Code
            </p>
            <p className="text-4xl font-bold tracking-[0.4em] text-foreground">
              {code}
            </p>
          </div>
        )}
      </div>
    </SurfaceCard>
  );
}
