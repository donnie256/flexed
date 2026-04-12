import { useNavigate } from "react-router-dom";
import { Shield, ChevronRight, Bell, Lock, LogOut } from "lucide-react";
import { MobileLayout } from "../components/layout/MobileLayout";
import { Button } from "../components/ui/Button";
import { PageIntro } from "../components/ui/PageIntro";
import { SurfaceCard } from "../components/ui/SurfaceCard";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { getInitials } from "../lib/utils";

export function ProfilePage() {
  const { student, refresh } = useAuth();
  const navigate = useNavigate();

  if (!student) return null;

  const settings = [
    {
      icon: Shield,
      title: "Sending Limit",
      subtitle: student.sendingLimit
        ? `Capped at $${student.sendingLimit} / day`
        : "No limit set",
      action: undefined,
    },
    {
      icon: Lock,
      title: "Change Transaction PIN",
      subtitle: "Update your 4-digit PIN",
      action: undefined,
    },
    {
      icon: Lock,
      title: "Campus Account",
      subtitle: "Linked · Read-only",
      action: undefined,
      locked: true,
    },
    {
      icon: Bell,
      title: "Notifications",
      subtitle: "Manage alerts",
      action: undefined,
    },
  ];

  async function handleLogout() {
    await api.post("/api/auth/logout");
    await refresh();
    navigate("/login", { replace: true });
  }

  return (
    <MobileLayout title="Profile" showNav>
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-5 px-4 pt-6 pb-6 sm:px-6 lg:px-8">
        <PageIntro
          eyebrow="Account"
          title="Profile"
          description="Review your FLEXED account details and security settings."
          className="w-full"
        />

        {/* Avatar */}
        <div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-2xl">
          {getInitials(student.firstName, student.lastName)}
        </div>

        <div className="text-center">
          <h2 className="text-xl font-bold text-foreground">
            {student.firstName} {student.lastName}
          </h2>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mt-1">
            {student.schoolName} Student
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {student.email}
          </p>
        </div>

        {/* Info cards */}
        <div className="grid w-full gap-3 sm:grid-cols-2">
          <SurfaceCard className="rounded-xl p-3 text-center">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
              Meal Plan
            </p>
            <p className="text-sm font-semibold text-foreground mt-1">
              {student.mealPlanType}
            </p>
          </SurfaceCard>
          <SurfaceCard className="rounded-xl bg-primary p-3 text-center text-primary-foreground">
            <p className="text-[10px] text-primary-foreground/70 uppercase tracking-wider font-semibold">
              Balance
            </p>
            <p className="text-sm font-semibold text-primary-foreground mt-1">
              ${student.flexBalance.toFixed(2)} Flex
            </p>
          </SurfaceCard>
        </div>

        {/* Settings */}
        <SurfaceCard className="w-full">
          <div className="flex items-center gap-2 mb-3">
            <p className="text-sm font-semibold text-foreground">
              Account Settings
            </p>
            <span className="text-[10px] bg-secondary/50 rounded px-1.5 py-0.5 text-muted-foreground uppercase font-semibold">
              Security
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {settings.map((s, i) => (
              <button
                key={i}
                onClick={s.action}
                disabled={!s.action}
                className="w-full flex items-center gap-3 bg-card rounded-xl p-3 text-left hover:bg-secondary/30 transition-all press-scale disabled:opacity-60"
              >
                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                  <s.icon className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    {s.title}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {s.subtitle}
                  </p>
                </div>
                {s.action && (
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                )}
                {"locked" in s && s.locked && (
                  <Lock className="w-3.5 h-3.5 text-muted-foreground" />
                )}
              </button>
            ))}
          </div>
        </SurfaceCard>

        {/* Logout */}
        <Button
          variant="outline"
          onClick={() => void handleLogout()}
          className="w-full rounded-xl gap-2 text-destructive border-destructive/30 hover:bg-destructive/10 press-scale"
        >
          <LogOut className="w-4 h-4" /> Log Out
        </Button>

        <p className="text-[10px] text-muted-foreground">
          FLEXED APP · {student.email}
        </p>
      </div>
    </MobileLayout>
  );
}
