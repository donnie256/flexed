import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

export function DashboardPage() {
  const { student, refresh } = useAuth();
  const navigate = useNavigate();

  if (!student) {
    return null;
  }

  async function handleLogout() {
    await api.post("/api/auth/logout");
    await refresh();
    navigate("/login", { replace: true });
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-6 py-12">
      <header className="space-y-2">
        <p className="text-sm font-medium tracking-wide text-slate-500 uppercase">
          FLEXED Demo Dashboard
        </p>
        <h1 className="text-3xl font-semibold text-slate-950">
          Welcome, {student.firstName}
        </h1>
        <p className="text-sm text-slate-600">
          This page is intentionally minimal and only exists to verify the auth
          flow.
        </p>
      </header>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-slate-500">Name</dt>
            <dd className="text-base text-slate-950">
              {student.firstName} {student.lastName}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-500">School</dt>
            <dd className="text-base text-slate-950">{student.schoolName}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-500">Meal Plan</dt>
            <dd className="text-base text-slate-950">{student.mealPlanType}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-500">Flex Balance</dt>
            <dd className="text-base text-slate-950">
              ${student.flexBalance.toFixed(2)}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-sm font-medium text-slate-500">Email</dt>
            <dd className="text-base text-slate-950">{student.email}</dd>
          </div>
        </dl>
      </section>

      <div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex w-fit items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900"
        >
          Log out
        </button>
      </div>
    </main>
  );
}
