import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="w-full max-w-4xl rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">
        <div className="space-y-6">
          <span className="inline-flex rounded-full border border-slate-200 px-3 py-1 text-xs font-medium tracking-[0.24em] text-slate-600 uppercase">
            University Budgeting Platform
          </span>
          <div className="space-y-3">
            <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
              FLEXED
            </h1>
            <p className="max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
              A clean starting point for building campus currency sharing,
              balances, and budgeting workflows.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Open Dashboard Placeholder
            </Link>
            <Link
              href="/onboarding"
              className="inline-flex items-center justify-center rounded-full border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-950"
            >
              View Onboarding Placeholder
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
