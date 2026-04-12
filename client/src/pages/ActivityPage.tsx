import { useEffect, useState } from "react";
import { MobileLayout } from "../components/layout/MobileLayout";
import { api } from "../lib/api";
import { formatRelativeTime } from "../lib/utils";

type HistoryEntry = {
  id: string;
  type: "sent" | "received";
  amount: number;
  counterpartyName: string;
  createdAt: string;
};

const tabs = ["All", "Sent", "Received"] as const;
type Tab = (typeof tabs)[number];

export function ActivityPage() {
  const [activeTab, setActiveTab] = useState<Tab>("All");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ history: HistoryEntry[] }>("/api/transfers/history?limit=50")
      .then((d) => setHistory(d.history))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = history.filter((tx) => {
    if (activeTab === "All") return true;
    if (activeTab === "Sent") return tx.type === "sent";
    return tx.type === "received";
  });

  const totalSent = history
    .filter((t) => t.type === "sent")
    .reduce((s, t) => s + t.amount, 0);
  const totalReceived = history
    .filter((t) => t.type === "received")
    .reduce((s, t) => s + t.amount, 0);

  return (
    <MobileLayout title="Activity" showNav>
      <div className="flex flex-col px-4 pt-4 pb-4 gap-4">
        <p className="text-sm text-muted-foreground">
          Your Flex activity, organized by time
        </p>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all press-scale ${
                activeTab === tab
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-foreground hover:bg-secondary/50"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Transaction list */}
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading activity...</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">No transactions yet.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {filtered.map((tx, i) => (
              <div
                key={tx.id}
                className="flex items-center justify-between bg-card rounded-xl p-3 animate-slide-up"
                style={{ animationDelay: `${i * 50}ms`, opacity: 0 }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary">
                    {tx.type === "sent" ? "↑" : "↓"}
                  </div>
                  <div>
                    <p className="text-sm text-foreground font-medium">
                      {tx.type === "sent"
                        ? `You sent ${tx.counterpartyName}`
                        : `${tx.counterpartyName} sent you`}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {formatRelativeTime(tx.createdAt)}
                    </p>
                  </div>
                </div>
                <p
                  className={`text-sm font-bold ${
                    tx.type === "received" ? "text-primary" : "text-foreground"
                  }`}
                >
                  {tx.type === "received" ? "+" : "-"}
                  {tx.amount} Flex
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Summary */}
        {history.length > 0 && (
          <div className="flex gap-3 mt-2">
            <div className="flex-1 bg-card rounded-xl p-4 text-center">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1">
                Flex Sent
              </p>
              <p className="text-xl font-bold text-foreground">
                {totalSent.toFixed(2)}{" "}
                <span className="text-xs text-primary">Flex</span>
              </p>
            </div>
            <div className="flex-1 bg-card rounded-xl p-4 text-center">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1">
                Flex Received
              </p>
              <p className="text-xl font-bold text-foreground">
                {totalReceived.toFixed(2)}{" "}
                <span className="text-xs text-primary">Flex</span>
              </p>
            </div>
          </div>
        )}
      </div>
    </MobileLayout>
  );
}
