import { AlertTriangle, ShieldCheck } from "lucide-react";
import { cn } from "../lib/utils";

type SpendingAlertProps = {
  status: "good" | "over";
  message: string;
};

export function SpendingAlert({ status, message }: SpendingAlertProps) {
  const isGood = status === "good";
  const Icon = isGood ? ShieldCheck : AlertTriangle;

  return (
    <div
      className={cn(
        "rounded-2xl border px-4 py-4 shadow-sm sm:px-5",
        isGood
          ? "border-primary/25 bg-primary/10 text-foreground"
          : "border-destructive/25 bg-destructive/10 text-foreground",
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
            isGood
              ? "bg-primary text-primary-foreground"
              : "bg-destructive text-destructive-foreground",
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">
            {isGood ? "Spending looks healthy" : "Spending needs attention"}
          </p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{message}</p>
        </div>
      </div>
    </div>
  );
}
