import { db } from "../lib/db";
import { serializeNotification } from "../lib/serializers";
import { analyzeSpending } from "./analyzeSpending";
import { getBudgetAdvice } from "./budgetAdvice";

type ChartPoint = {
  label: string;
  date: string;
  amount: number;
};

type SpendingEntry = {
  amount: number;
  category: string;
  createdAt: Date;
};

const FRONTEND_CATEGORIES = [
  "Dining Hall",
  "Coffee Shops",
  "Campus Store",
] as const;

const TRANSFER_CATEGORY = "Peer Transfer";

function roundCurrency(value: number) {
  return Math.round(value * 100) / 100;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfWeek(date: Date) {
  const start = startOfDay(date);
  const day = start.getDay();
  const diffToMonday = day === 0 ? 6 : day - 1;
  start.setDate(start.getDate() - diffToMonday);
  return start;
}

function getRollingAnalysisStart(date: Date) {
  const start = startOfDay(date);
  start.setDate(start.getDate() - 6);
  return start;
}

function formatWeekday(date: Date) {
  return date.toLocaleDateString("en-US", { weekday: "short" });
}

function isSameLedgerEvent(left: SpendingEntry, right: SpendingEntry) {
  return (
    left.category === right.category &&
    Math.abs(left.amount - right.amount) < 0.001 &&
    Math.abs(left.createdAt.getTime() - right.createdAt.getTime()) <= 10_000
  );
}

function canonicalizeCategory(category: string) {
  const normalized = category.trim().toLowerCase();

  if (!normalized) {
    return "Campus Store";
  }

  if (normalized.includes("peer transfer")) {
    return null;
  }

  if (normalized.includes("dining")) {
    return "Dining Hall";
  }

  if (
    normalized.includes("coffee") ||
    normalized.includes("cafe")
  ) {
    return "Coffee Shops";
  }

  if (
    normalized.includes("store") ||
    normalized.includes("book") ||
    normalized.includes("snack") ||
    normalized.includes("grocery")
  ) {
    return "Campus Store";
  }

  return "Campus Store";
}

export async function buildInsights(studentId: string, now = new Date()) {
  const weeklyStart = startOfWeek(now);
  const rollingAnalysisStart = getRollingAnalysisStart(now);
  const monthlyStart = startOfMonth(now);
  const recordsStart =
    rollingAnalysisStart < monthlyStart ? rollingAnalysisStart : monthlyStart;

  const [student, spendingTransactions, outgoingTransfers, latestNotification] =
    await Promise.all([
      db.student.findUnique({
        where: { id: studentId },
        select: {
          flexBalance: true,
        },
      }),
      db.spendingTransaction.findMany({
        where: {
          studentId,
          createdAt: {
            gte: recordsStart,
          },
        },
        orderBy: {
          createdAt: "asc",
        },
      }),
      db.transfer.findMany({
        where: {
          senderId: studentId,
          createdAt: {
            gte: recordsStart,
          },
        },
        orderBy: {
          createdAt: "asc",
        },
      }),
      db.notification.findFirst({
        where: {
          studentId,
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
    ]);

  if (!student) {
    throw new Error("Student could not be loaded for insights.");
  }

  const ledgerEntries: SpendingEntry[] = spendingTransactions.map((transaction) => ({
    amount: Number(transaction.amount),
    category: transaction.category,
    createdAt: transaction.createdAt,
  }));

  for (const transfer of outgoingTransfers) {
    const syntheticTransferEntry: SpendingEntry = {
      amount: Number(transfer.amount),
      category: TRANSFER_CATEGORY,
      createdAt: transfer.createdAt,
    };

    const alreadyMirrored = ledgerEntries.some((entry) =>
      isSameLedgerEvent(entry, syntheticTransferEntry),
    );

    if (!alreadyMirrored) {
      ledgerEntries.push(syntheticTransferEntry);
    }
  }

  ledgerEntries.sort(
    (left, right) => left.createdAt.getTime() - right.createdAt.getTime(),
  );

  const flexBalance = Number(student.flexBalance);
  const analysis = analyzeSpending(
    ledgerEntries.map((entry) => ({
      amount: entry.amount,
      createdAt: entry.createdAt,
    })),
    flexBalance,
    now,
  );

  const weeklyChartMap = new Map<string, number>();
  const weeklyChart: ChartPoint[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(weeklyStart);
    date.setDate(weeklyStart.getDate() + offset);
    const key = startOfDay(date).toISOString();
    weeklyChartMap.set(key, 0);
    weeklyChart.push({
      label: formatWeekday(date),
      date: key,
      amount: 0,
    });
  }

  let weeklySpend = 0;
  let monthlySpend = 0;
  const categoryTotals = new Map<string, number>();

  for (const entry of ledgerEntries) {
    const amount = entry.amount;
    const createdAt = entry.createdAt;

    if (createdAt >= monthlyStart && createdAt <= now) {
      monthlySpend += amount;
      const category = canonicalizeCategory(entry.category);

      if (category) {
        categoryTotals.set(
          category,
          roundCurrency((categoryTotals.get(category) ?? 0) + amount),
        );
      }
    }

    if (createdAt >= weeklyStart && createdAt <= now) {
      weeklySpend += amount;
      const key = startOfDay(createdAt).toISOString();

      if (weeklyChartMap.has(key)) {
        weeklyChartMap.set(
          key,
          roundCurrency((weeklyChartMap.get(key) ?? 0) + amount),
        );
      }
    }
  }

  const chart = weeklyChart.map((point) => ({
    ...point,
    amount: roundCurrency(weeklyChartMap.get(point.date) ?? 0),
  }));

  const visibleCategoryTotal = FRONTEND_CATEGORIES.reduce(
    (sum, category) => sum + (categoryTotals.get(category) ?? 0),
    0,
  );

  const categoryBreakdownBase = FRONTEND_CATEGORIES.map((category) => {
    const amount = roundCurrency(categoryTotals.get(category) ?? 0);

    return {
      category,
      amount,
      share:
        visibleCategoryTotal > 0
          ? roundCurrency((amount / visibleCategoryTotal) * 100)
          : 0,
    };
  }).filter((item) => item.amount > 0);

  return {
    weeklySpend: roundCurrency(weeklySpend),
    monthlySpend: roundCurrency(monthlySpend),
    weeklyChart: chart,
    categoryBreakdown: categoryBreakdownBase,
    analysis,
    budgetAdvice: getBudgetAdvice(categoryBreakdownBase, {
      avgDailySpend: analysis.avgDailySpend,
      flexBalance,
      monthlySpend: roundCurrency(monthlySpend),
      remainingDays: analysis.remainingDays,
      status: analysis.status,
      suggestedDailyCap: analysis.suggestedDailyCap,
      weeklySpend: roundCurrency(weeklySpend),
    }),
    daysRemaining: analysis.daysLeft,
    progress:
      monthlySpend > 0
        ? roundCurrency(monthlySpend / (monthlySpend + flexBalance))
        : 0,
    latestNotification: latestNotification
      ? serializeNotification(latestNotification)
      : null,
  };
}
