import { cn } from "../../lib/utils";

type StateNoticeTone = "default" | "error";

interface StateNoticeProps {
  children: React.ReactNode;
  tone?: StateNoticeTone;
  className?: string;
}

export function StateNotice({
  children,
  tone = "default",
  className,
}: StateNoticeProps) {
  return (
    <div
      className={cn(
        "rounded-xl border px-4 py-3 text-sm",
        tone === "default" &&
          "border-border/40 bg-background/50 text-muted-foreground",
        tone === "error" &&
          "border-destructive/20 bg-destructive/10 text-destructive",
        className,
      )}
    >
      {children}
    </div>
  );
}
