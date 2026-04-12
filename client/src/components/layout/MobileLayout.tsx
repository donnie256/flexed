import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";

interface MobileLayoutProps {
  children: React.ReactNode;
  title?: string;
  showBack?: boolean;
  backTo?: string;
  showNav?: boolean;
  rightSlot?: React.ReactNode;
}

export function MobileLayout({
  children,
  title,
  showBack,
  backTo,
  showNav = false,
  rightSlot,
}: MobileLayoutProps) {
  return (
    <div className="min-h-dvh bg-muted md:p-4 lg:p-6">
      <div className="relative mx-auto flex min-h-dvh w-full flex-col bg-background md:min-h-[calc(100dvh-2rem)] md:max-w-5xl md:overflow-hidden md:rounded-[32px] md:border md:border-border/40 md:shadow-[0_24px_80px_rgba(63,74,47,0.12)] lg:max-w-6xl">
        <AppHeader
          title={title}
          showBack={showBack}
          backTo={backTo}
          rightSlot={rightSlot}
        />
        <div
          className={`flex-1 overflow-y-auto pt-[73px] md:pt-[81px] ${
            showNav ? "pb-32 md:pb-32" : ""
          }`}
        >
          {children}
        </div>
        {showNav && <BottomNav />}
      </div>
    </div>
  );
}
