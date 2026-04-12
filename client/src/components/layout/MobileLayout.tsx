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
    <div className="flex justify-center min-h-screen bg-muted">
      <div className="w-full max-w-[375px] min-h-screen bg-background flex flex-col relative">
        <AppHeader
          title={title}
          showBack={showBack}
          backTo={backTo}
          rightSlot={rightSlot}
        />
        <div className="flex-1 overflow-y-auto">{children}</div>
        {showNav && <BottomNav />}
      </div>
    </div>
  );
}
