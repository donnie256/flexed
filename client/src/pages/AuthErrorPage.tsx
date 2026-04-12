import { Link, useSearchParams } from "react-router-dom";
import {
  AUTH_ERROR_MESSAGES,
  isAuthErrorCode,
  type AuthErrorCode,
} from "../lib/auth";

export function AuthErrorPage() {
  const [searchParams] = useSearchParams();
  const rawCode = searchParams.get("code") ?? undefined;
  const errorCode: AuthErrorCode = isAuthErrorCode(rawCode)
    ? rawCode
    : "authentication-failed";
  const error = AUTH_ERROR_MESSAGES[errorCode];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-6 py-12">
      <section className="space-y-4 rounded-lg border border-rose-200 bg-white p-6">
        <div className="space-y-2">
          <p className="text-sm font-medium tracking-wide text-rose-600 uppercase">
            Authentication Error
          </p>
          <h1 className="text-2xl font-semibold text-slate-950">
            {error.title}
          </h1>
          <p className="text-sm text-slate-600">{error.description}</p>
        </div>

        <Link
          to="/login"
          className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900"
        >
          Back to Login
        </Link>
      </section>
    </main>
  );
}
