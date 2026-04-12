import { TrendingUp, Coffee, BookOpen, Utensils, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { MobileLayout } from "../components/layout/MobileLayout";
import { Button } from "../components/ui/Button";
import { PageIntro } from "../components/ui/PageIntro";
import { SurfaceCard } from "../components/ui/SurfaceCard";
import { useAuth } from "../context/AuthContext";

const categories = [
  { icon: Utensils, label: "Dining Hall", amount: 45.5, pct: 60 },
  { icon: Coffee, label: "Coffee Shops", amount: 18.0, pct: 24 },
  { icon: BookOpen, label: "Campus Store", amount: 12.0, pct: 16 },
];

export function InsightsPage() {
  const { student } = useAuth();
  const navigate = useNavigate();

  // Gate: daily spending limit required to access Insights
  if (student && student.sendingLimit === null) {
    return (
      <MobileLayout title="Insights" showBack backTo="/dashboard" showNav>
        <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-5 px-4 pt-10 pb-6 sm:px-6 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
            <Lock className="h-9 w-9 text-primary" />
          </div>
          <PageIntro
            eyebrow="Setup Required"
            title="Insights Locked"
            description="A daily spending limit is required to unlock your spending insights. Set one now to see breakdowns and trends."
            className="text-center"
          />
          <SurfaceCard className="w-full">
            <p className="text-sm text-muted-foreground">
              Once you set a daily limit, this tab will show your spending
              patterns, category breakdowns, and weekly summaries.
            </p>
            <Button
              onClick={() => navigate("/spending-limit")}
              className="mt-4 w-full rounded-full py-4 font-semibold"
            >
              Set Daily Spending Limit
            </Button>
          </SurfaceCard>
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout title="Insights" showBack backTo="/dashboard" showNav>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pt-4 pb-6 sm:px-6 lg:px-8">
        <PageIntro
          eyebrow="Spending"
          title="Insights"
          description="A quick view of spending patterns and sample category data."
        />

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)]">
          {/* Chart placeholder */}
          <SurfaceCard>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-primary" />
              <p className="text-sm font-semibold text-foreground">
                Weekly Spending
              </p>
            </div>
            <div className="flex items-end gap-2 h-24">
              {[30, 55, 40, 70, 45, 80, 60].map((h, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full bg-primary rounded-t-sm"
                    style={{ height: `${h}%` }}
                  />
                  <span className="text-[8px] text-muted-foreground">
                    {["M", "T", "W", "T", "F", "S", "S"][i]}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground mt-2 text-center">
              Sample data · Connect real transactions to populate
            </p>
          </SurfaceCard>

          {/* Top categories */}
          <div>
            <p className="text-sm font-semibold text-foreground mb-3">
              Top Categories
            </p>
            <div className="flex flex-col gap-3">
              {categories.map((cat) => (
                <SurfaceCard key={cat.label} className="rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <cat.icon className="w-4 h-4 text-primary" />
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        {cat.label}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-foreground">
                      ${cat.amount.toFixed(2)}
                    </p>
                  </div>
                  <div className="w-full h-1.5 bg-secondary/50 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${cat.pct}%` }}
                    />
                  </div>
                </SurfaceCard>
              ))}
            </div>
          </div>
        </div>

        {/* Analysis cards */}
        <div className="grid gap-3 sm:grid-cols-2">
          <SurfaceCard className="rounded-xl p-3 text-center">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1">
              This Week
            </p>
            <p className="text-lg font-bold text-foreground">
              $75.50 <span className="text-xs text-primary">Flex</span>
            </p>
          </SurfaceCard>
          <SurfaceCard className="rounded-xl p-3 text-center">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1">
              This Month
            </p>
            <p className="text-lg font-bold text-foreground">
              $284.00 <span className="text-xs text-primary">Flex</span>
            </p>
          </SurfaceCard>
        </div>

        <p className="text-[10px] text-muted-foreground text-center">
          Insights are currently showing sample data
        </p>
      </div>
    </MobileLayout>
  );
}
