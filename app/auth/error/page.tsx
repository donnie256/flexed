import Link from "next/link";
import {
  AUTH_ERROR_MESSAGES,
  type AuthErrorCode,
  isAuthErrorCode,
} from "@/lib/auth/errors";

type ErrorPageProps = {
  searchParams: Promise<{
    code?: string;
  }>;
};

export default async function AuthErrorPage({ searchParams }: ErrorPageProps) {
  const params = await searchParams;
  const rawCode = params.code;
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
          href="/login"
          className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900"
        >
          Back to Login
        </Link>
      </section>
    </main>
  );
}
