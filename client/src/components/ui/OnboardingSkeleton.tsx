import { MobileLayout } from "../layout/MobileLayout";
import { Skeleton } from "./Skeleton";
import { SurfaceCard } from "./SurfaceCard";

export function OnboardingSkeleton() {
  return (
    <MobileLayout>
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 px-4 pb-6 pt-4 sm:px-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>

        <SurfaceCard className="space-y-5">
          <div className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
          <Skeleton className="h-12 w-full rounded-full" />
        </SurfaceCard>
      </div>
    </MobileLayout>
  );
}
