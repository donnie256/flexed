"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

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
    headers: {
      "Content-Type": "application/json",
    },
  });
}

export function DuoClient({ approvalDelayMs, code }: DuoClientProps) {
  const router = useRouter();
  const [uiState, setUiState] = useState<UiState>("pending");
  const [, startTransition] = useTransition();
  const finalizingRef = useRef(false);

  useEffect(() => {
    if (finalizingRef.current) {
      return;
    }

    const timer = window.setTimeout(() => {
      finalizingRef.current = true;
      setUiState("finalizing");

      startTransition(async () => {
        const response = await postJson("/api/auth/duo/finalize");
        const payload = (await response.json()) as DuoApiResponse;

        if (!response.ok || !payload.redirectTo) {
          router.replace("/auth/error?code=authentication-failed");
          return;
        }

        router.replace(payload.redirectTo);
      });
    }, approvalDelayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [approvalDelayMs, router]);

  return (
    <section className="space-y-6 rounded-lg border border-slate-200 bg-white p-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold text-slate-950">
          Duo Authentication
        </h1>
        {uiState === "finalizing" ? (
          <>
            <p className="text-sm text-slate-600">Redirecting now.</p>
            <div className="space-y-3 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-center">
              <div className="text-3xl text-emerald-600">✓</div>
              <p className="text-lg font-semibold text-emerald-700">
                Redirecting
              </p>
              <p className="text-sm text-emerald-700">
                Completing sign in now...
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-emerald-100">
                <div className="h-full w-full animate-pulse bg-emerald-500" />
              </div>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-slate-600">
              Use this code to verify your login. You will be redirected
              automatically in a few seconds.
            </p>
            <div className="rounded-md border border-slate-300 bg-slate-50 p-4 text-center">
              <p className="text-xs font-medium tracking-[0.24em] text-slate-500 uppercase">
                Verification Code
              </p>
              <p className="mt-2 text-4xl font-semibold tracking-[0.4em] text-slate-950">
                {code}
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
