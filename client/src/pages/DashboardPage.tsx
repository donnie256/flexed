import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Send, ArrowDownLeft } from "lucide-react";
import { MobileLayout } from "../components/layout/MobileLayout";
import { UserAvatar } from "../components/UserAvatar";
import { Button } from "../components/ui/Button";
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
  const [recentActivity, setRecentActivity] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    api
      .get<{ friends: Friend[] }>("/api/transfers/top-friends")
      .then((d) => setTopFriends(d.friends))
      .catch(() => {});

    api
      .get<{ history: HistoryEntry[] }>("/api/transfers/history?limit=6")
      .then((d) => setRecentActivity(d.history))
      .catch(() => {});
  }, []);

  if (!student) return null;

  return (
    <MobileLayout showNav>
      <div className="flex flex-col gap-5 pb-4 pt-2">
        {/* Profile balance card */}
        <div className="mx-4 rounded-2xl bg-card shadow-sm overflow-hidden p-4 flex items-center gap-4">
          <div className="w-[60px] h-[60px] rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-xl flex-shrink-0">
            {getInitials(student.firstName, student.lastName)}
          </div>
          <div className="flex flex-col min-w-0">
            <p className="text-sm font-bold text-foreground">
              {student.firstName} {student.lastName}
            </p>
            <p className="text-xs text-muted-foreground">{student.schoolName}</p>
            <p className="text-lg font-bold text-foreground mt-0.5">
              {student.flexBalance.toFixed(2)}{" "}
              <span className="text-sm text-primary">Flex</span>
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 px-4">
          <Button
            onClick={() => navigate("/send")}
            className="flex-1 py-5 rounded-xl text-sm font-semibold press-scale"
          >
            <Send className="w-4 h-4" /> Send Flex
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate("/request")}
            className="flex-1 py-5 rounded-xl text-sm font-semibold press-scale"
          >
            <ArrowDownLeft className="w-4 h-4" /> Request
          </Button>
        </div>

        {/* Insights banner */}
        <div className="px-4">
          <button
            onClick={() => navigate("/insights")}
            className="w-full bg-primary/10 rounded-xl p-4 text-left hover:bg-primary/20 transition-colors press-scale"
          >
            <p className="text-sm font-semibold text-foreground">
              View Insights
            </p>
            <p className="text-xs text-muted-foreground">
              See your spending trends and analysis
            </p>
          </button>
        </div>

        {/* Top friends */}
        {topFriends.length > 0 && (
          <div className="px-4">
            <p className="text-sm font-semibold text-foreground mb-3">
              Top Friends
            </p>
            <div className="flex gap-4 overflow-x-auto pb-2">
              {topFriends.map((f) => (
                <UserAvatar
                  key={f.id}
                  initials={getInitials(f.firstName, f.lastName)}
                  name={f.firstName}
                  size="sm"
                  onClick={() => navigate("/send")}
                />
              ))}
            </div>
          </div>
        )}

        {/* Recent activity */}
        <div className="px-4">
          <p className="text-sm font-semibold text-foreground mb-3">
            Recent Activity
          </p>
          {recentActivity.length === 0 ? (
            <p className="text-sm text-muted-foreground">No transactions yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {recentActivity.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between bg-card rounded-xl p-3"
                >
                  <div>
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
                    className={`text-sm font-bold ${
                      tx.type === "received"
                        ? "text-primary"
                        : "text-foreground"
                    }`}
                  >
                    {tx.type === "received" ? "+" : "-"}
                    {tx.amount} Flex
                  </p>
                </div>
              ))}
            </div>
          )}
          {recentActivity.length >= 6 && (
            <button
              onClick={() => navigate("/activity")}
              className="w-full mt-3 text-sm font-semibold text-primary hover:underline"
            >
              View All Activity
            </button>
          )}
        </div>
      </div>
    </MobileLayout>
  );
}
