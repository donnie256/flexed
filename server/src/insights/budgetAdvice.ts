type CategoryBreakdownItem = {
  category: string;
  amount: number;
  share: number;
};

type BudgetAdviceOptions = {
  avgDailySpend: number;
  flexBalance: number;
  monthlySpend: number;
  remainingDays: number;
  status: "good" | "over";
  suggestedDailyCap: number;
  weeklySpend: number;
};

function roundCurrency(value: number) {
  return Math.round(value * 100) / 100;
}

export function getBudgetAdvice(
  categoryBreakdown: CategoryBreakdownItem[],
  options: BudgetAdviceOptions,
) {
  const advice: string[] = [];
  const {
    avgDailySpend,
    flexBalance,
    monthlySpend,
    remainingDays,
    status,
    suggestedDailyCap,
    weeklySpend,
  } = options;

  const dailyBudget = roundCurrency(flexBalance / Math.max(1, remainingDays));
  const topCategory = categoryBreakdown.find((item) => item.amount > 0) ?? null;
  const hasSpending = monthlySpend > 0;

  // Tip 1 — pace relative to balance
  if (!hasSpending) {
    advice.push(
      `You have $${flexBalance.toFixed(2)} Flex remaining. Spread it over ${remainingDays} days and you can spend up to $${dailyBudget.toFixed(2)} per day without running short.`,
    );
  } else if (status === "over") {
    const overage = roundCurrency(avgDailySpend - suggestedDailyCap);
    advice.push(
      `You're spending $${avgDailySpend.toFixed(2)}/day on average — $${overage.toFixed(2)} over your $${suggestedDailyCap.toFixed(2)} daily target. Cutting back even slightly each day will keep your balance from running out early.`,
    );
  } else {
    advice.push(
      `You're averaging $${avgDailySpend.toFixed(2)}/day, right under your $${suggestedDailyCap.toFixed(2)} daily target. Keep this pace and your $${flexBalance.toFixed(2)} balance will last the full month.`,
    );
  }

  // Tip 2 — category-specific action
  if (topCategory) {
    if (topCategory.category === "Coffee Shops") {
      const coffeePerWeek = roundCurrency((topCategory.amount / 30) * 7);
      advice.push(
        `Coffee Shops is your top category at $${topCategory.amount.toFixed(2)} this month (${topCategory.share.toFixed(0)}% of spending). Skipping one visit per week saves around $${coffeePerWeek.toFixed(2)} — worth it if your balance is getting tight.`,
      );
    } else if (topCategory.category === "Dining Hall") {
      advice.push(
        `Dining Hall is your biggest expense at $${topCategory.amount.toFixed(2)} this month (${topCategory.share.toFixed(0)}%). Your meal plan covers full meals — save Flex swipes for times your plan won't cover, like late-night or weekend grab-and-go.`,
      );
    } else if (topCategory.category === "Campus Store") {
      advice.push(
        `Campus Store charges are your largest category at $${topCategory.amount.toFixed(2)} this month (${topCategory.share.toFixed(0)}%). Check whether items like snacks or supplies can be purchased cheaper off-campus to stretch your balance further.`,
      );
    } else {
      advice.push(
        `Your top spending category is ${topCategory.category} at $${topCategory.amount.toFixed(2)} this month (${topCategory.share.toFixed(0)}% of spending). Keep an eye on it — small purchases there add up fastest.`,
      );
    }
  } else if (hasSpending) {
    advice.push(
      `Your spending is spread evenly across categories. Focus on staying near $${suggestedDailyCap.toFixed(2)}/day total and you'll be in good shape.`,
    );
  }

  // Tip 3 — remaining balance plan
  if (hasSpending) {
    const projectedBalance = roundCurrency(
      flexBalance - avgDailySpend * remainingDays,
    );
    if (projectedBalance >= 0) {
      advice.push(
        `At your current pace you'll finish the month with ~$${projectedBalance.toFixed(2)} left. You have room to be flexible — just don't let a few big days throw off your average.`,
      );
    } else {
      const shortfall = Math.abs(projectedBalance);
      advice.push(
        `At your current pace you'd run out of Flex ~$${shortfall.toFixed(2)} short before month-end. Try to keep the next few days under $${Math.max(0, roundCurrency(suggestedDailyCap - 2)).toFixed(2)} to recover the buffer.`,
      );
    }
  } else {
    advice.push(
      `Once you start spending, check back here to see how your daily pace compares to your balance and get specific tips.`,
    );
  }

  return advice;
}
