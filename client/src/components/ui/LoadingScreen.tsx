import { MobileLayout } from "../layout/MobileLayout";
import { Skeleton } from "./Skeleton";
import { SurfaceCard } from "./SurfaceCard";

type LoadingScreenVariant = "form" | "content";

interface LoadingScreenProps {
  variant?: LoadingScreenVariant;
}

export function LoadingScreen({
  variant = "content",
}: LoadingScreenProps) {
  return (
    <MobileLayout>
      <div className="mx-auto flex min-h-[calc(100dvh-13rem)] w-full max-w-lg items-center px-4 pb-6 pt-8 sm:px-6">
        <SurfaceCard className="w-full space-y-5 p-5 sm:p-6">
          <div className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </div>

          <div className="h-px bg-border/30" />

          {variant === "form" ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
              <Skeleton className="h-12 w-full rounded-full" />
            </div>
          ) : (
            <div className="space-y-4">
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-full" />
            </div>
          )}
        </SurfaceCard>
      </div>
    </MobileLayout>
  );
}
