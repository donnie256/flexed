import { Link, useSearchParams } from "react-router-dom";
import {
  AUTH_ERROR_MESSAGES,
  isAuthErrorCode,
  type AuthErrorCode,
} from "../lib/auth";
import { MobileLayout } from "../components/layout/MobileLayout";
import { SurfaceCard } from "../components/ui/SurfaceCard";

export function AuthErrorPage() {
  const [searchParams] = useSearchParams();
  const rawCode = searchParams.get("code") ?? undefined;
  const errorCode: AuthErrorCode = isAuthErrorCode(rawCode)
    ? rawCode
    : "authentication-failed";
  const error = AUTH_ERROR_MESSAGES[errorCode];

  return (
    <MobileLayout>
      <main className="mx-auto flex min-h-[calc(100dvh-13rem)] w-full max-w-xl flex-col justify-center px-6 py-12">
        <SurfaceCard className="space-y-4 border-rose-200">
          <div className="space-y-2">
            <p className="text-sm font-medium uppercase tracking-wide text-rose-600">
              Authentication Error
            </p>
            <h1 className="text-2xl font-semibold text-foreground">
              {error.title}
            </h1>
            <p className="text-sm text-muted-foreground">{error.description}</p>
          </div>

          <Link
            to="/login"
            className="inline-flex items-center justify-center rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground"
          >
            Back to Login
          </Link>
        </SurfaceCard>
      </main>
    </MobileLayout>
  );
}
