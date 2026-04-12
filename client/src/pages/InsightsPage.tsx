import { useEffect, useState } from "react"
import {
  BookOpen,
  Car,
  Coffee,
  Lock,
  ShoppingBag,
  TrendingUp,
  Utensils,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { MobileLayout } from "../components/layout/MobileLayout"
import { Button } from "../components/ui/Button"
import { PageIntro } from "../components/ui/PageIntro"
import { Skeleton } from "../components/ui/Skeleton"
import { StateNotice } from "../components/ui/StateNotice"
import { SurfaceCard } from "../components/ui/SurfaceCard"
import { useAuth } from "../context/AuthContext"
import { api } from "../lib/api"

type InsightMessage = {
  type: "positive" | "warning" | "neutral"
  message: string
}

type InsightsResponse = {
  weeklySpend: number
  monthlySpend: number
  dailySeries: {
    date: string
    amount: number
  }[]
  categoryTotals: {
    category: string
    amount: number
    pct: number
  }[]
  flexLongevityDays: number | null
  trendDelta: number
  withinLimit: boolean | null
  insights: InsightMessage[]
}

type CategoryIcon = typeof Utensils

function getCategoryIcon(category: string): CategoryIcon {
  if (category === "Dining Hall") {
    return Utensils
  }

  if (category === "Coffee Shops") {
    return Coffee
  }

  if (category === "Campus Store") {
    return BookOpen
  }

  if (category === "Convenience") {
    return ShoppingBag
  }

  return Car
}

function formatCurrency(amount: number) {
  return `$${amount.toFixed(2)}`
}

function formatWeekday(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
  }).charAt(0)
}

function getBarHeight(amount: number, maxAmount: number) {
  if (amount <= 0 || maxAmount <= 0) {
    return 0
  }

  return Math.max(10, Math.round((amount / maxAmount) * 100))
}

function getInsightCardTone(type: InsightMessage["type"]) {
  if (type === "positive") {
    return "border-l-4 border-l-emerald-500"
  }

  if (type === "warning") {
    return "border-l-4 border-l-amber-500"
  }

  return ""
}

export function InsightsPage() {
  const { student } = useAuth()
  const navigate = useNavigate()
  const [insights, setInsights] = useState<InsightsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    if (!student || student.sendingLimit === null) {
      setLoading(false)
      setError(null)
      setInsights(null)
      return () => {
        cancelled = true
      }
    }

    async function loadInsights() {
      try {
        const payload = await api.get<InsightsResponse>("/api/insights")

        if (cancelled) {
          return
        }

        setInsights(payload)
        setError(null)
      } catch {
        if (!cancelled) {
          setError("We couldn't load your insights right now.")
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadInsights()

    return () => {
      cancelled = true
    }
  }, [student])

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
    )
  }

  const maxDailyAmount = Math.max(
    ...(insights?.dailySeries.slice(-7).map((entry) => entry.amount) ?? [0]),
    0,
  )
  const hasSpendingData =
    insights?.dailySeries.some((entry) => entry.amount > 0) ?? false
  const weeklyChartSeries = insights?.dailySeries.slice(-7) ?? []

  return (
    <MobileLayout title="Insights" showBack backTo="/dashboard" showNav>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pt-4 pb-6 sm:px-6 lg:px-8">
        <PageIntro
          eyebrow="Spending"
          title="Insights"
          description="A quick view of your recent spending patterns and projected Flex runway."
        />

        {loading ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-56 rounded-2xl" />
            <div className="grid gap-3 sm:grid-cols-3">
              <Skeleton className="h-24 rounded-2xl" />
              <Skeleton className="h-24 rounded-2xl" />
              <Skeleton className="h-24 rounded-2xl" />
            </div>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <Skeleton className="h-56 rounded-2xl" />
              <Skeleton className="h-56 rounded-2xl" />
            </div>
            <div className="flex flex-col gap-3">
              <Skeleton className="h-20 rounded-2xl" />
              <Skeleton className="h-20 rounded-2xl" />
            </div>
          </div>
        ) : error ? (
          <StateNotice tone="error">{error}</StateNotice>
        ) : insights ? (
          <>
            <SurfaceCard>
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Spending Trend
                  </p>
                  <p className="mt-1 text-lg font-bold text-foreground">
                    This Week
                  </p>
                </div>
                <div className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  {insights.trendDelta >= 0 ? "+" : ""}
                  {insights.trendDelta.toFixed(1)}% vs prior week
                </div>
              </div>

              <div className="flex h-44 items-end gap-1.5">
                {weeklyChartSeries.map((entry) => (
                  <div
                    key={entry.date}
                    className="flex min-w-0 flex-1 flex-col items-center gap-1"
                  >
                    <div className="flex h-32 w-full items-end">
                      <div
                        className="w-full rounded-t-md bg-primary"
                        style={{
                          height: `${getBarHeight(entry.amount, maxDailyAmount)}%`,
                        }}
                      />
                    </div>
                    <span className="text-[9px] text-muted-foreground">
                      {formatWeekday(entry.date)}
                    </span>
                  </div>
                ))}
              </div>
            </SurfaceCard>

            <div className="grid gap-3 sm:grid-cols-3">
              <SurfaceCard className="rounded-xl p-4 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  This Week
                </p>
                <p className="mt-2 text-xl font-bold text-foreground">
                  {formatCurrency(insights.weeklySpend)}
                </p>
              </SurfaceCard>

              <SurfaceCard className="rounded-xl p-4 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  This Month
                </p>
                <p className="mt-2 text-xl font-bold text-foreground">
                  {formatCurrency(insights.monthlySpend)}
                </p>
              </SurfaceCard>

              {insights.flexLongevityDays !== null ? (
                <SurfaceCard className="rounded-xl p-4 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Flex Runway
                  </p>
                  <p className="mt-2 text-xl font-bold text-foreground">
                    {insights.flexLongevityDays} days
                  </p>
                </SurfaceCard>
              ) : null}
            </div>

            {!hasSpendingData ? (
              <StateNotice>No spending data yet.</StateNotice>
            ) : null}

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
              <div className="flex flex-col gap-3">
                <p className="text-sm font-semibold text-foreground">
                  Insight Cards
                </p>

                {insights.insights.map((insight) => (
                  <SurfaceCard
                    key={`${insight.type}-${insight.message}`}
                    className={getInsightCardTone(insight.type)}
                  >
                    <p className="text-sm text-foreground">{insight.message}</p>
                  </SurfaceCard>
                ))}
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <p className="text-sm font-semibold text-foreground">
                    Top Categories
                  </p>
                </div>

                {insights.categoryTotals.length > 0 ? (
                  insights.categoryTotals.map((category) => {
                    const Icon = getCategoryIcon(category.category)

                    return (
                      <SurfaceCard key={category.category} className="rounded-xl p-3">
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                              <Icon className="h-4 w-4 text-primary" />
                            </div>
                            <p className="text-sm font-medium text-foreground">
                              {category.category}
                            </p>
                          </div>

                          <p className="text-sm font-bold text-foreground">
                            {formatCurrency(category.amount)}
                          </p>
                        </div>

                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary/50">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{
                              width: `${Math.max(0, Math.min(100, category.pct))}%`,
                            }}
                          />
                        </div>
                      </SurfaceCard>
                    )
                  })
                ) : (
                  <SurfaceCard className="rounded-xl p-3">
                    <p className="text-sm text-center text-muted-foreground">
                      No category data available yet.
                    </p>
                  </SurfaceCard>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </MobileLayout>
  )
}
