import { useEffect, useState } from "react";
import {
  Bell,
  BellRing,
  CheckCheck,
  CheckCircle2,
  CircleAlert,
  Info,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import {
  type AppNotification,
  emitNotificationsUpdated,
  requestBrowserNotificationPermission,
  showNewBrowserNotifications,
  subscribeToNotificationUpdates,
} from "../lib/notifications";
import { cn, formatRelativeTime } from "../lib/utils";

type NotificationsResponse = {
  notifications: AppNotification[];
  unreadCount: number;
};

function getNotificationIcon(type: AppNotification["type"]) {
  if (type === "warning") {
    return CircleAlert;
  }

  if (type === "success") {
    return CheckCircle2;
  }

  return Info;
}

export function NotificationBell() {
  const { student } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!student) {
      return;
    }

    requestBrowserNotificationPermission();
  }, [student]);

  useEffect(() => {
    if (!student) {
      return;
    }

    let cancelled = false;

    async function loadNotifications() {
      try {
        const payload = await api.get<NotificationsResponse>(
          "/api/notifications?limit=10",
        );

        if (cancelled) {
          return;
        }

        setNotifications(payload.notifications);
        setUnreadCount(payload.unreadCount);
        showNewBrowserNotifications(payload.notifications);
      } catch {
        if (!cancelled) {
          setNotifications([]);
          setUnreadCount(0);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadNotifications();

    const unsubscribe = subscribeToNotificationUpdates(() => {
      void loadNotifications();
    });
    const onFocus = () => {
      void loadNotifications();
    };
    const intervalId = window.setInterval(() => {
      void loadNotifications();
    }, 30000);

    window.addEventListener("focus", onFocus);

    return () => {
      cancelled = true;
      unsubscribe();
      window.removeEventListener("focus", onFocus);
      window.clearInterval(intervalId);
    };
  }, [student]);

  if (!student) {
    return null;
  }

  async function markRead(ids?: string[]) {
    try {
      const payload = await api.patch<NotificationsResponse>(
        "/api/notifications/read",
        ids && ids.length > 0 ? { ids } : {},
      );
      setNotifications(payload.notifications);
      setUnreadCount(payload.unreadCount);
      emitNotificationsUpdated();
    } catch {
      // Ignore notification update failures so the rest of the page stays usable.
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Open notifications"
        onClick={() => setIsOpen((current) => !current)}
        className="relative rounded-full p-2 transition-colors hover:bg-secondary/50"
      >
        {unreadCount > 0 ? (
          <BellRing className="h-5 w-5 text-primary" />
        ) : (
          <Bell className="h-5 w-5 text-foreground" />
        )}
        {unreadCount > 0 ? (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border/40 bg-card shadow-[0_18px_40px_rgba(63,74,47,0.18)]">
          <div className="flex items-center justify-between border-b border-border/30 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-foreground">Alerts</p>
              <p className="text-[10px] text-muted-foreground">
                {unreadCount} unread
              </p>
            </div>
            <button
              type="button"
              onClick={() => void markRead()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto p-2">
            {loading ? (
              <div className="px-2 py-3 text-sm text-muted-foreground">
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-2 py-3 text-sm text-muted-foreground">
                No notifications yet.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {notifications.map((notification) => {
                  const Icon = getNotificationIcon(notification.type);

                  return (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() =>
                        !notification.read
                          ? void markRead([notification.id])
                          : undefined
                      }
                      className={cn(
                        "rounded-xl border px-3 py-3 text-left transition-colors",
                        notification.read
                          ? "border-border/20 bg-background/50"
                          : "border-primary/20 bg-primary/10 hover:bg-primary/20",
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={cn(
                            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                            notification.type === "warning" &&
                              "bg-destructive/10 text-destructive",
                            notification.type === "success" &&
                              "bg-primary/14 text-primary",
                            notification.type === "info" &&
                              "bg-secondary/50 text-foreground",
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-foreground">
                              {notification.title}
                            </p>
                            {!notification.read ? (
                              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
                            ) : null}
                          </div>
                          <p className="mt-1 text-xs leading-5 text-muted-foreground">
                            {notification.message}
                          </p>
                          <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {formatRelativeTime(notification.createdAt)}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
