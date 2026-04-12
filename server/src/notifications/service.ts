import { NotificationType } from "@prisma/client";
import { db } from "../lib/db";
import { serializeNotification } from "../lib/serializers";
import { buildInsights } from "../insights/service";

type CreateNotificationInput = {
  studentId: string;
  title: string;
  message: string;
  type: NotificationType;
};

type CheckAndNotifyInput = {
  studentId: string;
  transactionAmount?: number;
};

async function createNotification(input: CreateNotificationInput) {
  const notification = await db.notification.create({
    data: {
      studentId: input.studentId,
      title: input.title,
      message: input.message,
      type: input.type,
    },
  });

  return serializeNotification(notification);
}

async function hasRecentNotification(
  studentId: string,
  title: string,
  since: Date,
  type?: NotificationType,
) {
  const existing = await db.notification.findFirst({
    where: {
      studentId,
      title,
      createdAt: {
        gte: since,
      },
      ...(type ? { type } : {}),
    },
  });

  return existing !== null;
}

export async function checkAndNotify({
  studentId,
  transactionAmount,
}: CheckAndNotifyInput) {
  const createdNotifications: Array<
    Awaited<ReturnType<typeof createNotification>>
  > = [];
  const insights = await buildInsights(studentId);

  if (typeof transactionAmount === "number" && transactionAmount > 25) {
    createdNotifications.push(
      await createNotification({
        studentId,
        title: "High Spending Noticed",
        message: `A $${transactionAmount.toFixed(2)} Flex purchase was just recorded.`,
        type: NotificationType.WARNING,
      }),
    );
  }

  if (insights.analysis.status === "over") {
    const recentWarning = await hasRecentNotification(
      studentId,
      "Spending Alert",
      new Date(Date.now() - 1000 * 60 * 60 * 18),
      NotificationType.WARNING,
    );

    if (!recentWarning) {
      createdNotifications.push(
        await createNotification({
          studentId,
          title: "Spending Alert",
          message: `You're overspending. Your balance may run out in ${
            insights.analysis.daysLeft === null
              ? 0
              : insights.analysis.daysLeft.toFixed(1)
          } days.`,
          type: NotificationType.WARNING,
        }),
      );
    }
  } else if (insights.analysis.totalSpent > 0) {
    const recentSuccess = await hasRecentNotification(
      studentId,
      "Good Job",
      new Date(Date.now() - 1000 * 60 * 60 * 72),
      NotificationType.SUCCESS,
    );

    if (!recentSuccess) {
      createdNotifications.push(
        await createNotification({
          studentId,
          title: "Good Job",
          message: "You're managing your flex well. Keep it up.",
          type: NotificationType.SUCCESS,
        }),
      );
    }
  }

  return createdNotifications;
}

export async function listNotifications(studentId: string, limit = 12) {
  const notifications = await db.notification.findMany({
    where: {
      studentId,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: limit,
  });

  const unreadCount = await db.notification.count({
    where: {
      studentId,
      read: false,
    },
  });

  return {
    notifications: notifications.map(serializeNotification),
    unreadCount,
  };
}

export async function markNotificationsRead(studentId: string, ids?: string[]) {
  await db.notification.updateMany({
    where: {
      studentId,
      ...(ids && ids.length > 0 ? { id: { in: ids } } : {}),
      read: false,
    },
    data: {
      read: true,
    },
  });

  return listNotifications(studentId);
}

export async function notifyRequestCreated(
  receiverId: string,
  senderName: string,
  amount: number,
) {
  return createNotification({
    studentId: receiverId,
    title: "Flex Request",
    message: `${senderName} requested $${amount.toFixed(2)} Flex from you.`,
    type: NotificationType.INFO,
  });
}

export async function notifyTransferReceived(
  receiverId: string,
  senderName: string,
  amount: number,
) {
  return createNotification({
    studentId: receiverId,
    title: "Flex Received",
    message: `${senderName} sent you $${amount.toFixed(2)} Flex.`,
    type: NotificationType.SUCCESS,
  });
}
