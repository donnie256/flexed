export type AppNotification = {
  id: string;
  studentId: string;
  title: string;
  message: string;
  type: "info" | "warning" | "success";
  read: boolean;
  createdAt: string;
};

const NOTIFICATIONS_EVENT = "flexed:notifications-updated";
const BROWSER_PROMPT_KEY = "flexed-browser-notifications-prompted";
const BROWSER_SEEN_KEY = "flexed-browser-notifications-seen";

function canUseBrowserNotifications() {
  return typeof window !== "undefined" && "Notification" in window;
}

function readSeenIds() {
  if (typeof window === "undefined") {
    return new Set<string>();
  }

  try {
    const rawValue = window.localStorage.getItem(BROWSER_SEEN_KEY);

    if (!rawValue) {
      return new Set<string>();
    }

    return new Set<string>(JSON.parse(rawValue) as string[]);
  } catch {
    return new Set<string>();
  }
}

function writeSeenIds(seenIds: Set<string>) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    BROWSER_SEEN_KEY,
    JSON.stringify([...seenIds].slice(-50)),
  );
}

export function emitNotificationsUpdated() {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event(NOTIFICATIONS_EVENT));
}

export function subscribeToNotificationUpdates(listener: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  window.addEventListener(NOTIFICATIONS_EVENT, listener);
  return () => window.removeEventListener(NOTIFICATIONS_EVENT, listener);
}

export function requestBrowserNotificationPermission() {
  if (!canUseBrowserNotifications()) {
    return;
  }

  if (window.localStorage.getItem(BROWSER_PROMPT_KEY)) {
    return;
  }

  window.localStorage.setItem(BROWSER_PROMPT_KEY, "true");
  void window.Notification.requestPermission().catch(() => undefined);
}

export function showNewBrowserNotifications(notifications: AppNotification[]) {
  if (!canUseBrowserNotifications()) {
    return;
  }

  if (window.Notification.permission !== "granted") {
    return;
  }

  const seenIds = readSeenIds();
  const unseen = notifications
    .filter((notification) => !notification.read && !seenIds.has(notification.id))
    .slice(0, 2);

  unseen.forEach((notification) => {
    seenIds.add(notification.id);
    new window.Notification(notification.title, {
      body: notification.message,
    });
  });

  writeSeenIds(seenIds);
}
