import { NotificationBell } from "../NotificationBell";
import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";

interface MobileLayoutProps {
  children: React.ReactNode;
  title?: string;
  showBack?: boolean;
  backTo?: string;
  showNav?: boolean;
  rightSlot?: React.ReactNode;
  showNotifications?: boolean;
}

export function MobileLayout({
  children,
  title,
  showBack,
  backTo,
  showNav = false,
  rightSlot,
  showNotifications = showNav,
}: MobileLayoutProps) {
  const resolvedRightSlot =
    showNotifications || rightSlot ? (
      <div className="flex items-center justify-end gap-1">
        {showNotifications ? <NotificationBell /> : null}
        {rightSlot}
      </div>
    ) : undefined;

  return (
    <div className="min-h-dvh bg-muted md:p-4 lg:p-6">
      <div className="relative mx-auto flex min-h-dvh w-full flex-col bg-background md:min-h-[calc(100dvh-2rem)] md:max-w-5xl md:overflow-hidden md:rounded-4xl md:border md:border-border/40 md:shadow-[0_24px_80px_rgba(63,74,47,0.12)] lg:max-w-6xl">
        <AppHeader
          title={title}
          showBack={showBack}
          backTo={backTo}
          rightSlot={resolvedRightSlot}
        />
        <div
          className={`flex-1 overflow-y-auto pt-18.25 md:pt-20.25 ${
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
