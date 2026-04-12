import { TrendingUp, Coffee, BookOpen, Utensils } from "lucide-react";
import { MobileLayout } from "../components/layout/MobileLayout";

const categories = [
  { icon: Utensils, label: "Dining Hall", amount: 45.5, pct: 60 },
  { icon: Coffee, label: "Coffee Shops", amount: 18.0, pct: 24 },
  { icon: BookOpen, label: "Campus Store", amount: 12.0, pct: 16 },
];

export function InsightsPage() {
  return (
    <MobileLayout title="Insights" showBack backTo="/dashboard">
      <div className="flex flex-col px-4 pt-4 pb-4 gap-4">
        <p className="text-sm text-muted-foreground">
          Your spending trends at a glance
        </p>

        {/* Chart placeholder */}
        <div className="bg-card rounded-2xl p-5">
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
        </div>

        {/* Top categories */}
        <div>
          <p className="text-sm font-semibold text-foreground mb-3">
            Top Categories
          </p>
          <div className="flex flex-col gap-3">
            {categories.map((cat) => (
              <div key={cat.label} className="bg-card rounded-xl p-3">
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
              </div>
            ))}
          </div>
        </div>

        {/* Analysis cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-card rounded-xl p-3 text-center">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1">
              This Week
            </p>
            <p className="text-lg font-bold text-foreground">
              $75.50 <span className="text-xs text-primary">Flex</span>
            </p>
          </div>
          <div className="bg-card rounded-xl p-3 text-center">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1">
              This Month
            </p>
            <p className="text-lg font-bold text-foreground">
              $284.00 <span className="text-xs text-primary">Flex</span>
            </p>
          </div>
        </div>

        <p className="text-[10px] text-muted-foreground text-center">
          Insights are currently showing sample data
        </p>
      </div>
    </MobileLayout>
  );
}
