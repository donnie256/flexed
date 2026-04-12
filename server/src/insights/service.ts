import { db } from "../lib/db";
import type { InsightMessage, InsightsPayload } from "./types";

function roundCurrency(value: number) {
  return Math.round(value * 100) / 100;
}

function roundPct(value: number) {
  return Math.round(value * 10) / 10;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function shiftDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function formatCalendarDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function calculateTrendDelta(current: number, prior: number) {
  if (prior === 0 && current === 0) {
    return 0;
  }

  if (prior === 0 && current > 0) {
    return 100;
  }

  return roundPct(((current - prior) / prior) * 100);
}

function buildInsights(params: {
  withinLimit: boolean | null;
  trendDelta: number;
  topCategory: { category: string; pct: number } | null;
  flexLongevityDays: number | null;
}): InsightMessage[] {
  const messages: InsightMessage[] = [];
  const { withinLimit, trendDelta, topCategory, flexLongevityDays } = params;

  if (withinLimit === true && trendDelta < 20) {
    messages.push({
      type: "positive",
      message: "You're staying within your daily limit. Keep it up.",
    });
  }

  if (trendDelta > 20) {
    messages.push({
      type: "warning",
      message: `Your spending is up ${trendDelta.toFixed(1)}% compared to last week.`,
    });
  }

  if (topCategory && topCategory.pct > 40) {
    messages.push({
      type: "neutral",
      message: `Most of your spending goes to ${topCategory.category}.`,
    });
  }

  if (flexLongevityDays !== null && flexLongevityDays < 14) {
    messages.push({
      type: "warning",
      message: `At this rate, your Flex balance runs out in ${flexLongevityDays} days.`,
    });
  }

  if (flexLongevityDays !== null && flexLongevityDays > 30) {
    messages.push({
      type: "positive",
      message: "Your Flex balance should last over a month at your current pace.",
    });
  }

  if (withinLimit === false) {
    messages.push({
      type: "warning",
      message: "You've been averaging above your daily limit this week.",
    });
  }

  if (messages.length === 0) {
    messages.push({
      type: "neutral",
      message: "We need a bit more recent spending to spot a clear pattern.",
    });
  }

  return messages.slice(0, 4);
}

export async function getInsights(studentId: string): Promise<InsightsPayload> {
  const today = startOfDay(new Date());
  const thirtyDayStart = shiftDays(today, -29);

  const [student, transactions] = await Promise.all([
    db.student.findUnique({
      where: { id: studentId },
      select: {
        flexBalance: true,
        sendingLimit: true,
      },
    }),
    db.spendingTransaction.findMany({
      where: {
        studentId,
        createdAt: {
          gte: thirtyDayStart,
        },
      },
      orderBy: {
        createdAt: "asc",
      },
      select: {
        amount: true,
        category: true,
        source: true,
        createdAt: true,
      },
    }),
  ]);

  if (!student) {
    throw new Error("Student could not be loaded for insights.");
  }

  const dailyTotals = new Map<string, number>();
  const categoryTotalsMap = new Map<string, number>();
  let weeklySpend = 0;
  let monthlySpend = 0;
  let currentSevenDaySpend = 0;
  let priorSevenDaySpend = 0;
  let recentFlexSpend = 0;

  const weeklyStart = shiftDays(today, -6);
  const currentTrendStart = shiftDays(today, -6);
  const priorTrendStart = shiftDays(today, -13);
  const priorTrendEnd = shiftDays(today, -7);
  const flexRunwayStart = shiftDays(today, -13);

  for (const transaction of transactions) {
    const amount = Number(transaction.amount);
    const day = startOfDay(transaction.createdAt);
    const dayKey = formatCalendarDate(day);

    monthlySpend += amount;
    dailyTotals.set(dayKey, roundCurrency((dailyTotals.get(dayKey) ?? 0) + amount));
    categoryTotalsMap.set(
      transaction.category,
      roundCurrency((categoryTotalsMap.get(transaction.category) ?? 0) + amount),
    );

    if (day >= weeklyStart) {
      weeklySpend += amount;
    }

    if (day >= currentTrendStart) {
      currentSevenDaySpend += amount;
    } else if (day >= priorTrendStart && day <= priorTrendEnd) {
      priorSevenDaySpend += amount;
    }

    if (day >= flexRunwayStart && transaction.source === "FLEXED") {
      recentFlexSpend += amount;
    }
  }

  const dailySeries = Array.from({ length: 30 }, (_, index) => {
    const date = shiftDays(thirtyDayStart, index);
    const key = formatCalendarDate(date);

    return {
      date: key,
      amount: roundCurrency(dailyTotals.get(key) ?? 0),
    };
  });

  const categoryTotals = Array.from(categoryTotalsMap.entries())
    .map(([category, amount]) => ({
      category,
      amount: roundCurrency(amount),
      pct: monthlySpend > 0 ? roundPct((amount / monthlySpend) * 100) : 0,
    }))
    .sort((left, right) => right.amount - left.amount);

  const avgDailySpend = weeklySpend / 7;
  const withinLimit =
    student.sendingLimit === null
      ? null
      : avgDailySpend <= Number(student.sendingLimit);

  const avgDailyFlexSpend = recentFlexSpend / 14;
  const flexLongevityDays =
    avgDailyFlexSpend > 0
      ? Math.floor(Number(student.flexBalance) / avgDailyFlexSpend)
      : null;

  const trendDelta = calculateTrendDelta(
    roundCurrency(currentSevenDaySpend),
    roundCurrency(priorSevenDaySpend),
  );

  const insights = buildInsights({
    withinLimit,
    trendDelta,
    topCategory: categoryTotals[0]
      ? {
          category: categoryTotals[0].category,
          pct: categoryTotals[0].pct,
        }
      : null,
    flexLongevityDays,
  });

  return {
    weeklySpend: roundCurrency(weeklySpend),
    monthlySpend: roundCurrency(monthlySpend),
    dailySeries,
    categoryTotals,
    flexLongevityDays,
    trendDelta,
    withinLimit,
    insights,
  };
}
