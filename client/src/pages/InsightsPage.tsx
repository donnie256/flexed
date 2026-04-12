import { useEffect, useState } from "react";
import { TrendingUp, Coffee, BookOpen, Utensils, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { SpendingAlert } from "../components/SpendingAlert";
import { MobileLayout } from "../components/layout/MobileLayout";
import { Button } from "../components/ui/Button";
import { PageIntro } from "../components/ui/PageIntro";
import { Skeleton } from "../components/ui/Skeleton";
import { StateNotice } from "../components/ui/StateNotice";
import { SurfaceCard } from "../components/ui/SurfaceCard";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import type { AppNotification } from "../lib/notifications";

type InsightStatus = "good" | "over";

type WeeklyChartPoint = {
  label: string;
  date: string;
  amount: number;
};

type CategoryBreakdownItem = {
  category: string;
  amount: number;
  share: number;
};

type InsightsResponse = {
  weeklySpend: number;
  monthlySpend: number;
  weeklyChart: WeeklyChartPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  analysis: {
    status: InsightStatus;
    message: string;
    daysLeft: number | null;
    avgDailySpend: number;
    totalSpent: number;
    remainingDays: number;
    suggestedDailyCap: number;
    windowDays: number;
  };
  budgetAdvice: string[];
  daysRemaining: number | null;
  progress: number;
  latestNotification: AppNotification | null;
};

type CategoryCard = {
  icon: typeof Utensils;
  label: string;
  amount: number;
  pct: number;
};

function getCategoryIcon(category: string) {
  const normalized = category.toLowerCase();

  if (normalized.includes("dining")) {
    return Utensils;
  }

  if (normalized.includes("coffee")) {
    return Coffee;
  }

  return BookOpen;
}

function getBarHeight(amount: number, maxAmount: number) {
  if (amount <= 0 || maxAmount <= 0) {
    return 0;
  }

  return Math.max(12, Math.round((amount / maxAmount) * 100));
}

function getShortDayLabel(label: string) {
  return label.charAt(0);
}

export function InsightsPage() {
  const { student } = useAuth();
  const navigate = useNavigate();
  const [insights, setInsights] = useState<InsightsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadInsights() {
      try {
        const payload = await api.get<InsightsResponse>("/api/insights");

        if (cancelled) {
          return;
        }

        setInsights(payload);
        setError(null);
      } catch {
        if (!cancelled) {
          setError("We couldn't load your insights right now.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadInsights();

    return () => {
      cancelled = true;
    };
  }, []);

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

  const maxChartAmount = Math.max(
    ...(insights?.weeklyChart.map((point) => point.amount) ?? [0]),
    0,
  );

  const categories: CategoryCard[] =
    insights?.categoryBreakdown.slice(0, 3).map((category) => ({
      icon: getCategoryIcon(category.category),
      label: category.category,
      amount: category.amount,
      pct: category.share,
    })) ?? [];

  return (
    <MobileLayout title="Insights" showBack backTo="/dashboard" showNav>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pt-4 pb-6 sm:px-6 lg:px-8">
        <PageIntro
          eyebrow="Spending"
          title="Insights"
          description="A quick view of spending patterns and your real category data."
        />

        {loading ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-24 rounded-2xl" />
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)]">
              <Skeleton className="h-48 rounded-2xl" />
              <Skeleton className="h-48 rounded-2xl" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-20 rounded-2xl" />
              <Skeleton className="h-20 rounded-2xl" />
            </div>
          </div>
        ) : error ? (
          <StateNotice tone="error">{error}</StateNotice>
        ) : insights ? (
          <>
            <SpendingAlert
              status={insights.analysis.status}
              message={insights.analysis.message}
            />

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)]">
              <SurfaceCard>
                <div className="mb-4 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  <p className="text-sm font-semibold text-foreground">
                    Weekly Spending
                  </p>
                </div>
                <div className="flex h-24 items-end gap-2">
                  {insights.weeklyChart.map((point) => (
                    <div
                      key={point.date}
                      className="flex flex-1 flex-col items-center gap-1"
                    >
                      <div
                        className="w-full rounded-t-sm bg-primary"
                        style={{
                          height: `${getBarHeight(point.amount, maxChartAmount)}%`,
                        }}
                      />
                      <span className="text-[8px] text-muted-foreground">
                        {getShortDayLabel(point.label)}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-center text-[10px] text-muted-foreground">
                  {insights.weeklySpend > 0
                    ? `$${insights.weeklySpend.toFixed(2)} spent across ${insights.weeklyChart.filter((p) => p.amount > 0).length} day(s) this week`
                    : "Based on your last 7 days of logged transactions"}
                </p>
              </SurfaceCard>

              <div>
                {insights.budgetAdvice.length > 0 ? (
                  <>
                    <p className="mb-3 text-sm font-semibold text-foreground">
                      Budget Tips
                    </p>
                    <div className="mb-4 flex flex-col gap-2">
                      {insights.budgetAdvice.slice(0, 3).map((tip) => (
                        <SurfaceCard key={tip} className="rounded-xl p-3">
                          <p className="text-sm text-foreground">{tip}</p>
                        </SurfaceCard>
                      ))}
                    </div>
                  </>
                ) : null}

                <p className="mb-3 text-sm font-semibold text-foreground">
                  Top Categories
                </p>
                <div className="flex flex-col gap-3">
                  {categories.length > 0 ? (
                    categories.map((cat) => (
                      <SurfaceCard key={cat.label} className="rounded-xl p-3">
                        <div className="mb-2 flex items-center justify-between">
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
                            style={{ width: `${Math.max(0, Math.min(100, cat.pct))}%` }}
                          />
                        </div>
                      </SurfaceCard>
                    ))
                  ) : (
                    <SurfaceCard className="rounded-xl p-3">
                      <p className="text-sm text-muted-foreground text-center">
                        No spending this month yet. Categories will appear once you make your first transaction.
                      </p>
                    </SurfaceCard>
                  )}
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <SurfaceCard className="rounded-xl p-3 text-center">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  This Week
                </p>
                <p className="text-lg font-bold text-foreground">
                  ${insights.weeklySpend.toFixed(2)}{" "}
                  <span className="text-xs text-primary">Flex</span>
                </p>
              </SurfaceCard>
              <SurfaceCard className="rounded-xl p-3 text-center">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  This Month
                </p>
                <p className="text-lg font-bold text-foreground">
                  ${insights.monthlySpend.toFixed(2)}{" "}
                  <span className="text-xs text-primary">Flex</span>
                </p>
              </SurfaceCard>
            </div>
          </>
        ) : null}
      </div>
    </MobileLayout>
  );
}
