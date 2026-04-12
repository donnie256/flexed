import type {
  MoneyRequest,
  Notification,
  NotificationType,
  RequestStatus,
  SpendingTransaction,
  Student,
} from "@prisma/client";

function decimalToNumber(value: { toString(): string } | null | undefined) {
  if (value === null || value === undefined) {
    return null;
  }

  return Number(value.toString());
}

export function serializeStudent(student: Student) {
  return {
    ...student,
    flexBalance: decimalToNumber(student.flexBalance) ?? 0,
    sendingLimit: decimalToNumber(student.sendingLimit),
    weeklyLimit: decimalToNumber(student.weeklyLimit),
    monthlyLimit: decimalToNumber(student.monthlyLimit),
  };
}

export function serializeTransaction(transaction: SpendingTransaction) {
  return {
    id: transaction.id,
    studentId: transaction.studentId,
    amount: decimalToNumber(transaction.amount) ?? 0,
    category: transaction.category,
    createdAt: transaction.createdAt.toISOString(),
  };
}

export function serializeRequest(request: MoneyRequest) {
  return {
    id: request.id,
    senderId: request.senderId,
    receiverId: request.receiverId,
    amount: decimalToNumber(request.amount) ?? 0,
    status: request.status.toLowerCase() as Lowercase<RequestStatus>,
    createdAt: request.createdAt.toISOString(),
  };
}

export function serializeNotification(notification: Notification) {
  return {
    id: notification.id,
    studentId: notification.studentId,
    title: notification.title,
    message: notification.message,
    type: notification.type.toLowerCase() as Lowercase<NotificationType>,
    read: notification.read,
    createdAt: notification.createdAt.toISOString(),
  };
}
