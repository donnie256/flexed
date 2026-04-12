import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DuoClient } from "../components/DuoClient";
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
        // If the server returns a redirectTo (e.g. invalid pending duo), use it.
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
    return null;
  }

  if (state.status === "error") {
    return null;
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-6 py-12">
      <DuoClient
        approvalDelayMs={state.data.approvalDelayMs}
        code={state.data.code}
      />
    </main>
  );
}
