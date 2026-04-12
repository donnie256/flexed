import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

type TopFriend = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  schoolName: string;
};

export function DashboardPage() {
  const { student, refresh } = useAuth();
  const navigate = useNavigate();
  const [topFriends, setTopFriends] = useState<TopFriend[]>([]);

  useEffect(() => {
    api
      .get<{ friends: TopFriend[] }>("/api/transfers/top-friends")
      .then((data) => setTopFriends(data.friends))
      .catch(() => setTopFriends([]));
  }, []);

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

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-950">Top Friends</h2>
          <p className="text-sm text-slate-600">
            Demo-only quick recipients selected from the student database.
          </p>
        </div>

        <div className="mt-4 space-y-3">
          {topFriends.length > 0 ? (
            topFriends.map((friend) => (
              <div
                key={friend.id}
                className="rounded-md border border-slate-300 px-4 py-3"
              >
                <p className="text-sm font-medium text-slate-950">
                  {friend.firstName} {friend.lastName}
                </p>
                <p className="text-sm text-slate-600">{friend.email}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-600">No top friends available.</p>
          )}
        </div>
      </section>

      <div className="flex gap-3">
        <Link
          to="/send"
          className="inline-flex w-fit items-center justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white"
        >
          Send / Request
        </Link>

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
