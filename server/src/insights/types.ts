export type InsightMessage = {
  type: "positive" | "warning" | "neutral";
  message: string;
};

export type InsightsPayload = {
  weeklySpend: number;
  monthlySpend: number;
  dailySeries: {
    date: string;
    amount: number;
  }[];
  categoryTotals: {
    category: string;
    amount: number;
    pct: number;
  }[];
  flexLongevityDays: number | null;
  trendDelta: number;
  withinLimit: boolean | null;
  insights: InsightMessage[];
};
