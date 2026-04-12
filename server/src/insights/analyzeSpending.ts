type AnalyzableTransaction = {
  amount: number;
  createdAt: Date | string;
};

export type SpendingAnalysis = {
  status: "good" | "over";
  message: string;
  daysLeft: number | null;
  avgDailySpend: number;
  totalSpent: number;
  remainingDays: number;
  suggestedDailyCap: number;
  windowDays: number;
};

const ANALYSIS_WINDOW_DAYS = 7;

function roundCurrency(value: number) {
  return Math.round(value * 100) / 100;
}

function roundOneDecimal(value: number) {
  return Math.round(value * 10) / 10;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function getRemainingDaysInMonth(now: Date) {
  const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return Math.max(1, lastDayOfMonth.getDate() - now.getDate() + 1);
}

export function analyzeSpending(
  transactions: AnalyzableTransaction[],
  flexBalance: number,
  now = new Date(),
): SpendingAnalysis {
  const today = startOfDay(now);
  const windowStart = new Date(today);
  windowStart.setDate(windowStart.getDate() - (ANALYSIS_WINDOW_DAYS - 1));

  const recentTransactions = transactions.filter((transaction) => {
    const createdAt = new Date(transaction.createdAt);
    return createdAt >= windowStart && createdAt <= now;
  });

  const totalSpent = roundCurrency(
    recentTransactions.reduce((sum, transaction) => sum + transaction.amount, 0),
  );
  const avgDailySpend = roundCurrency(totalSpent / ANALYSIS_WINDOW_DAYS);
  const remainingDays = getRemainingDaysInMonth(now);
  const suggestedDailyCap = roundCurrency(flexBalance / remainingDays);
  const daysLeft =
    avgDailySpend > 0 ? roundOneDecimal(flexBalance / avgDailySpend) : null;
  const status = avgDailySpend <= suggestedDailyCap ? "good" : "over";
  const message =
    status === "good"
      ? "You're on the right path. Your spending is sustainable."
      : `You've spent $${totalSpent.toFixed(2)} in the last ${ANALYSIS_WINDOW_DAYS} days. At this rate, your flex balance will run out in about ${
          daysLeft === null ? "0" : daysLeft.toFixed(1)
        } days.`;

  return {
    status,
    message,
    daysLeft,
    avgDailySpend,
    totalSpent,
    remainingDays,
    suggestedDailyCap,
    windowDays: ANALYSIS_WINDOW_DAYS,
  };
}
