import { cn } from "../../lib/utils";

interface SurfaceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function SurfaceCard({
  children,
  className,
  ...props
}: SurfaceCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border/30 bg-card p-4 shadow-sm sm:p-5",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
