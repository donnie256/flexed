import {
  Activity,
  ArrowRightLeft,
  Home,
  TrendingUp,
  User,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

type NavTab = {
  icon: typeof Home;
  label: string;
  path: string;
};

const tabs: NavTab[] = [
  { icon: Home, label: "Home", path: "/dashboard" },
  { icon: Activity, label: "Activity", path: "/activity" },
  { icon: TrendingUp, label: "Insights", path: "/insights" },
  { icon: User, label: "Profile", path: "/profile" },
];

function NavItem({
  icon: Icon,
  isActive,
  label,
  onClick,
}: {
  icon: NavTab["icon"];
  isActive: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex min-w-0 flex-col items-center justify-end gap-1 px-1 py-1.5 transition-colors ${
        isActive ? "text-primary" : "text-muted-foreground"
      }`}
    >
      <Icon className="h-5 w-5" />
      <span className="text-[10px] font-medium leading-none sm:text-[11px]">
        {label}
      </span>
    </button>
  );
}

export function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const isTransferActive =
    location.pathname.startsWith("/send") ||
    location.pathname.startsWith("/request");

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] md:px-6 md:pb-4">
      <div className="mx-auto w-full md:max-w-5xl lg:max-w-6xl">
        <div className="relative">
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-8 w-full md:h-9"
            preserveAspectRatio="none"
            viewBox="0 0 390 36"
          >
            <path
              d="M0 24 H126 C146 24 154 6 195 6 C236 6 244 24 264 24 H390 V36 H0 Z"
              fill="var(--color-card)"
              stroke="rgba(128, 146, 95, 0.28)"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <div className="relative mt-5 bg-card/98 px-2 pb-2 pt-2 shadow-[0_-12px_32px_rgba(63,74,47,0.12)] backdrop-blur-sm md:rounded-2xl md:border md:border-border/40 md:px-4">
            <div className="grid grid-cols-5 items-end gap-1">
              <NavItem
                icon={tabs[0].icon}
                isActive={location.pathname.startsWith(tabs[0].path)}
                label={tabs[0].label}
                onClick={() => navigate(tabs[0].path)}
              />
              <NavItem
                icon={tabs[1].icon}
                isActive={location.pathname.startsWith(tabs[1].path)}
                label={tabs[1].label}
                onClick={() => navigate(tabs[1].path)}
              />

              <button
                aria-label="Open send and request"
                onClick={() => navigate("/send")}
                className="flex min-w-0 flex-col items-center justify-end px-1"
              >
                <div
                  className={`flex h-14 w-14 -translate-y-5 items-center justify-center rounded-full border-4 border-card bg-primary text-primary-foreground shadow-[0_10px_24px_rgba(63,74,47,0.16)] transition-transform ${
                    isTransferActive ? "scale-[1.02]" : "hover:scale-[1.02]"
                  }`}
                >
                  <ArrowRightLeft className="h-5 w-5" />
                </div>
                <span
                  className={`-mt-3 whitespace-nowrap text-[10px] font-semibold leading-none ${
                    isTransferActive ? "text-primary" : "text-foreground"
                  }`}
                >
                  Send & Request
                </span>
              </button>

              <NavItem
                icon={tabs[2].icon}
                isActive={location.pathname.startsWith(tabs[2].path)}
                label={tabs[2].label}
                onClick={() => navigate(tabs[2].path)}
              />
              <NavItem
                icon={tabs[3].icon}
                isActive={location.pathname.startsWith(tabs[3].path)}
                label={tabs[3].label}
                onClick={() => navigate(tabs[3].path)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
