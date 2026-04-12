import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { MobileLayout } from "../components/layout/MobileLayout";
import { PageIntro } from "../components/ui/PageIntro";
import { Skeleton } from "../components/ui/Skeleton";
import { StateNotice } from "../components/ui/StateNotice";
import { SurfaceCard } from "../components/ui/SurfaceCard";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { getInitials, formatRelativeTime } from "../lib/utils";

type Friend = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  schoolName: string;
};

type HistoryEntry = {
  id: string;
  type: "sent" | "received";
  amount: number;
  counterpartyName: string;
  createdAt: string;
};

export function DashboardPage() {
  const { student } = useAuth();
  const navigate = useNavigate();
  const [topFriends, setTopFriends] = useState<Friend[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(true);
  const [recentActivity, setRecentActivity] = useState<HistoryEntry[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ friends: Friend[] }>("/api/transfers/top-friends")
      .then((d) => setTopFriends(d.friends))
      .catch(() => {})
      .finally(() => setFriendsLoading(false));

    api
      .get<{ history: HistoryEntry[] }>("/api/transfers/history?limit=6")
      .then((d) => setRecentActivity(d.history))
      .catch(() => {})
      .finally(() => setActivityLoading(false));
  }, []);

  if (!student) return null;

  return (
    <MobileLayout showNav>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pb-6 pt-3 sm:px-6 lg:px-8">
        <PageIntro
          eyebrow="Overview"
          title={`Hi, ${student.firstName}`}
          description="Check your balance, send Flex, and keep up with recent activity."
        />

        <SurfaceCard className="bg-primary text-primary-foreground">
          <div className="flex items-center gap-4">
            <div className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full bg-primary-foreground/16 text-xl font-bold text-primary-foreground">
              {getInitials(student.firstName, student.lastName)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-primary-foreground/80">
                Available balance
              </p>
              <p className="mt-1 text-3xl font-bold tracking-tight">
                ${student.flexBalance.toFixed(2)}{" "}
                <span className="text-base font-semibold">Flex</span>
              </p>
              <p className="mt-1 text-xs text-primary-foreground/80">
                {student.firstName} {student.lastName} · {student.schoolName}
              </p>
            </div>
          </div>
        </SurfaceCard>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <div className="flex flex-col gap-5">
            {/* Top friends */}
            <SurfaceCard>
              <div className="mb-3">
                <p className="text-sm font-semibold text-foreground">
                  Top Friends
                </p>
              </div>
              {friendsLoading ? (
                <div className="flex flex-col gap-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-3 p-3">
                      <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-28" />
                        <Skeleton className="h-3 w-44" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : topFriends.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {topFriends.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => navigate("/send", { state: { recipient: f } })}
                      className="flex items-center gap-3 rounded-xl bg-background/60 p-3 text-left transition-colors hover:bg-secondary/50"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                        {getInitials(f.firstName, f.lastName)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {f.firstName} {f.lastName}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {f.email}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>
                  ))}
                </div>
              ) : (
                <StateNotice>
                  No frequent contacts yet. Start a transfer to build your top
                  friends list.
                </StateNotice>
              )}
            </SurfaceCard>
          </div>

          {/* Recent activity */}
          <SurfaceCard>
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Recent Activity
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Your latest sent and received transfers.
                </p>
              </div>
              {recentActivity.length >= 6 ? (
                <button
                  onClick={() => navigate("/activity")}
                  className="shrink-0 text-sm font-semibold text-primary hover:underline"
                >
                  View all
                </button>
              ) : null}
            </div>
            {activityLoading ? (
              <div className="flex flex-col gap-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-xl bg-background/60 p-3"
                  >
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-44" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                    <Skeleton className="ml-4 h-4 w-16 shrink-0" />
                  </div>
                ))}
              </div>
            ) : recentActivity.length === 0 ? (
              <StateNotice>
                No transactions yet. Your activity will appear here after your
                first transfer.
              </StateNotice>
            ) : (
              <div className="flex flex-col gap-2">
                {recentActivity.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-xl bg-background/60 p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-foreground">
                        {tx.type === "sent"
                          ? `You sent ${tx.counterpartyName}`
                          : `${tx.counterpartyName} sent you`}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {formatRelativeTime(tx.createdAt)}
                      </p>
                    </div>
                    <p
                      className={`ml-4 shrink-0 text-sm font-bold ${
                        tx.type === "received"
                          ? "text-primary"
                          : "text-foreground"
                      }`}
                    >
                      {tx.type === "received" ? "+" : "-"}$
                      {tx.amount} Flex
                    </p>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      </div>
    </MobileLayout>
  );
}
