import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";
import {
  PaymentRequestStatus,
  Prisma,
  type PaymentRequest,
  type Transfer,
} from "@prisma/client";
import { db } from "../lib/db";
import {
  checkAndNotify,
  notifyTransferReceived,
} from "../notifications/service";

const MIN_TRANSFER_AMOUNT = 5;
const PIN_PATTERN = /^\d{4}$/;
const REQUEST_EXPIRY_MS = 24 * 60 * 60 * 1000;

export type SendRecipient = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  schoolName: string;
};

const RECIPIENT_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  schoolName: true,
} satisfies Prisma.StudentSelect;

type StudentBalanceSelect = {
  flexBalance: true;
};

const STUDENT_BALANCE_SELECT = {
  flexBalance: true,
} satisfies StudentBalanceSelect;

export type SendMoneySuccess = {
  ok: true;
  duplicated: boolean;
  transfer: {
    id: string;
    requestId: string;
    senderId: string;
    recipientId: string;
    amount: number;
    note: string | null;
    createdAt: string;
    type: "SEND";
  };
  senderBalance: number;
  recipientBalance: number;
};

export type SendMoneyFailureCode =
  | "invalid-request"
  | "recipient-not-found"
  | "self-transfer"
  | "invalid-amount"
  | "minimum-amount"
  | "pin-not-set"
  | "invalid-pin"
  | "insufficient-balance";

export type SendMoneyFailure = {
  ok: false;
  code: SendMoneyFailureCode;
  error: string;
  status: number;
};

export type SendMoneyResult = SendMoneySuccess | SendMoneyFailure;

type SendMoneyInput = {
  senderId: string;
  recipientId: string;
  amount: number;
  pin: string;
  requestId: string;
  note: string;
};

export type TransferHistoryEntry = {
  id: string;
  type: "sent" | "received";
  amount: number;
  counterpartyName: string;
  note: string | null;
  createdAt: string;
};

export type PendingPaymentRequest = {
  id: string;
  amount: number;
  reason: string;
  createdAt: string;
  expiresAt: string;
  counterpartyId: string;
  counterpartyName: string;
  counterpartyEmail: string;
};

export type PendingPaymentRequestsSummary = {
  sent: PendingPaymentRequest[];
  received: PendingPaymentRequest[];
};

export type CreatePaymentRequestSuccess = {
  ok: true;
  duplicated: boolean;
  request: {
    id: string;
    requestKey: string;
    requesterId: string;
    recipientId: string;
    amount: number;
    reason: string;
    status: "PENDING" | "ACCEPTED";
    createdAt: string;
    expiresAt: string;
  };
};

export type PaymentRequestFailureCode =
  | "invalid-request"
  | "recipient-not-found"
  | "self-request"
  | "invalid-amount"
  | "minimum-amount"
  | "reason-required"
  | "request-not-found"
  | "request-expired"
  | "request-already-handled"
  | "pin-not-set"
  | "invalid-pin"
  | "insufficient-balance"
  | "daily-limit-exceeded";

export type PaymentRequestFailure = {
  ok: false;
  code: PaymentRequestFailureCode;
  error: string;
  status: number;
};

export type CreatePaymentRequestResult =
  | CreatePaymentRequestSuccess
  | PaymentRequestFailure;

export type AcceptPaymentRequestSuccess = {
  ok: true;
  transfer: {
    id: string;
    requestId: string;
    senderId: string;
    recipientId: string;
    amount: number;
    note: string | null;
    createdAt: string;
    type: "SEND";
  };
  payerBalance: number;
};

export type AcceptPaymentRequestResult =
  | AcceptPaymentRequestSuccess
  | PaymentRequestFailure;

export type RejectPaymentRequestResult =
  | {
      ok: true;
      deletedRequestId: string;
    }
  | PaymentRequestFailure;

type CreatePaymentRequestInput = {
  requesterId: string;
  recipientId: string;
  amount: number;
  reason: string;
  requestKey: string;
};

type AcceptPaymentRequestInput = {
  requestId: string;
  recipientId: string;
  pin: string;
};

type RejectPaymentRequestInput = {
  requestId: string;
  recipientId: string;
};

function formatTransfer(transfer: Transfer) {
  return {
    id: transfer.id,
    requestId: transfer.requestId,
    senderId: transfer.senderId,
    recipientId: transfer.recipientId,
    amount: Number(transfer.amount),
    note: transfer.note,
    createdAt: transfer.createdAt.toISOString(),
    type: "SEND" as const,
  };
}

function formatPaymentRequest(request: PaymentRequest) {
  return {
    id: request.id,
    requestKey: request.requestKey,
    requesterId: request.requesterId,
    recipientId: request.recipientId,
    amount: Number(request.amount),
    reason: request.reason,
    status: request.status,
    createdAt: request.createdAt.toISOString(),
    expiresAt: request.expiresAt.toISOString(),
  };
}

function hasAtMostTwoDecimals(amount: number) {
  return Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-8;
}

function normalizeOptionalNote(note: string) {
  const trimmed = note.trim();
  return trimmed ? trimmed : null;
}

function normalizeRequiredReason(reason: string) {
  return reason.trim();
}

function buildSendFailure(
  code: SendMoneyFailureCode,
  error: string,
  status: number,
): SendMoneyFailure {
  return {
    ok: false,
    code,
    error,
    status,
  };
}

function buildRequestFailure(
  code: PaymentRequestFailureCode,
  error: string,
  status: number,
): PaymentRequestFailure {
  return {
    ok: false,
    code,
    error,
    status,
  };
}

function getStartOfToday() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return start;
}

async function cleanupExpiredRequests() {
  await db.paymentRequest.deleteMany({
    where: {
      status: PaymentRequestStatus.PENDING,
      expiresAt: {
        lte: new Date(),
      },
    },
  });
}

async function buildExistingTransferSuccess(
  transfer: Transfer,
): Promise<SendMoneySuccess> {
  const [sender, recipient] = await Promise.all([
    db.student.findUnique({
      where: {
        id: transfer.senderId,
      },
      select: STUDENT_BALANCE_SELECT,
    }),
    db.student.findUnique({
      where: {
        id: transfer.recipientId,
      },
      select: STUDENT_BALANCE_SELECT,
    }),
  ]);

  if (!sender || !recipient) {
    throw new Error("Transfer participants could not be loaded.");
  }

  return {
    ok: true,
    duplicated: true,
    transfer: formatTransfer(transfer),
    senderBalance: Number(sender.flexBalance),
    recipientBalance: Number(recipient.flexBalance),
  };
}

async function buildExistingPaymentRequestSuccess(
  request: PaymentRequest,
): Promise<CreatePaymentRequestSuccess> {
  return {
    ok: true,
    duplicated: true,
    request: formatPaymentRequest(request),
  };
}

async function validateDailySendingLimit({
  amount,
  studentId,
  tx,
}: {
  amount: Prisma.Decimal;
  studentId: string;
  tx: Prisma.TransactionClient;
}): Promise<PaymentRequestFailure | null> {
  const student = await tx.student.findUnique({
    where: {
      id: studentId,
    },
    select: {
      sendingLimit: true,
    },
  });

  if (!student) {
    return buildRequestFailure("invalid-request", "Authenticated student is invalid.", 401);
  }

  if (student.sendingLimit === null) {
    return null;
  }

  const todayTransfers = await tx.transfer.aggregate({
    where: {
      senderId: studentId,
      createdAt: {
        gte: getStartOfToday(),
      },
    },
    _sum: {
      amount: true,
    },
  });

  const alreadySent = Number(todayTransfers._sum.amount ?? 0);
  const limit = Number(student.sendingLimit);
  const nextTotal = alreadySent + Number(amount);

  if (nextTotal > limit) {
    return buildRequestFailure(
      "daily-limit-exceeded",
      `This action would exceed your daily limit of $${limit.toFixed(2)}.`,
      400,
    );
  }

  return null;
}

export async function listSendRecipients(senderId: string): Promise<SendRecipient[]> {
  return db.student.findMany({
    where: {
      id: {
        not: senderId,
      },
      status: "active",
    },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    select: RECIPIENT_SELECT,
  });
}

export async function listTopFriends(
  senderId: string,
  limit = 4,
): Promise<SendRecipient[]> {
  const recipients = await db.student.findMany({
    where: {
      id: {
        not: senderId,
      },
      status: "active",
    },
    select: RECIPIENT_SELECT,
  });

  return [...recipients]
    .sort((left, right) => {
      const leftRank = createHash("sha256")
        .update(`${senderId}:${left.id}`)
        .digest("hex");
      const rightRank = createHash("sha256")
        .update(`${senderId}:${right.id}`)
        .digest("hex");

      return leftRank.localeCompare(rightRank);
    })
    .slice(0, limit);
}

export async function listTransferHistory(
  studentId: string,
  limit = 20,
): Promise<TransferHistoryEntry[]> {
  const transfers = await db.transfer.findMany({
    where: {
      OR: [{ senderId: studentId }, { recipientId: studentId }],
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      sender: { select: { firstName: true, lastName: true } },
      recipient: { select: { firstName: true, lastName: true } },
    },
  });

  return transfers.map((transfer) => {
    const isSender = transfer.senderId === studentId;
    const counterparty = isSender ? transfer.recipient : transfer.sender;

    return {
      id: transfer.id,
      type: isSender ? ("sent" as const) : ("received" as const),
      amount: Number(transfer.amount),
      counterpartyName: `${counterparty.firstName} ${counterparty.lastName}`,
      note: transfer.note,
      createdAt: transfer.createdAt.toISOString(),
    };
  });
}

export async function listPendingPaymentRequests(
  studentId: string,
): Promise<PendingPaymentRequestsSummary> {
  await cleanupExpiredRequests();

  const requests = await db.paymentRequest.findMany({
    where: {
      status: PaymentRequestStatus.PENDING,
      OR: [{ requesterId: studentId }, { recipientId: studentId }],
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      requester: {
        select: {
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      recipient: {
        select: {
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
  });

  const sent: PendingPaymentRequest[] = [];
  const received: PendingPaymentRequest[] = [];

  for (const request of requests) {
    if (request.requesterId === studentId) {
      sent.push({
        id: request.id,
        amount: Number(request.amount),
        reason: request.reason,
        createdAt: request.createdAt.toISOString(),
        expiresAt: request.expiresAt.toISOString(),
        counterpartyId: request.recipientId,
        counterpartyName: `${request.recipient.firstName} ${request.recipient.lastName}`,
        counterpartyEmail: request.recipient.email,
      });
      continue;
    }

    received.push({
      id: request.id,
      amount: Number(request.amount),
      reason: request.reason,
      createdAt: request.createdAt.toISOString(),
      expiresAt: request.expiresAt.toISOString(),
      counterpartyId: request.requesterId,
      counterpartyName: `${request.requester.firstName} ${request.requester.lastName}`,
      counterpartyEmail: request.requester.email,
    });
  }

  return {
    sent,
    received,
  };
}

export async function searchRecipients(
  senderId: string,
  query: string,
  limit = 8,
): Promise<SendRecipient[]> {
  const normalizedQuery = query.trim();

  if (!normalizedQuery) {
    return [];
  }

  return db.student.findMany({
    where: {
      id: {
        not: senderId,
      },
      status: "active",
      OR: [
        {
          firstName: {
            contains: normalizedQuery,
            mode: "insensitive",
          },
        },
        {
          lastName: {
            contains: normalizedQuery,
            mode: "insensitive",
          },
        },
        {
          email: {
            contains: normalizedQuery,
            mode: "insensitive",
          },
        },
      ],
    },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    take: limit,
    select: RECIPIENT_SELECT,
  });
}

export async function sendMoney({
  senderId,
  recipientId,
  amount,
  pin,
  requestId,
  note,
}: SendMoneyInput): Promise<SendMoneyResult> {
  if (
    !senderId.trim() ||
    !recipientId.trim() ||
    !requestId.trim() ||
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    typeof pin !== "string" ||
    typeof note !== "string"
  ) {
    return buildSendFailure("invalid-request", "Malformed send money request.", 400);
  }

  if (senderId === recipientId) {
    return buildSendFailure("self-transfer", "You cannot send money to yourself.", 400);
  }

  if (amount <= 0 || !hasAtMostTwoDecimals(amount)) {
    return buildSendFailure(
      "invalid-amount",
      "Amount must be a positive number with at most two decimals.",
      400,
    );
  }

  if (amount < MIN_TRANSFER_AMOUNT) {
    return buildSendFailure(
      "minimum-amount",
      `Amount must be at least ${MIN_TRANSFER_AMOUNT} Flex dollars.`,
      400,
    );
  }

  if (!PIN_PATTERN.test(pin)) {
    return buildSendFailure("invalid-pin", "PIN must be a 4-digit number.", 400);
  }

  const normalizedAmount = new Prisma.Decimal(amount.toFixed(2));
  const normalizedNote = normalizeOptionalNote(note);

  try {
    const result = await db.$transaction(
      async (tx): Promise<SendMoneyResult> => {
        const existingTransfer = await tx.transfer.findUnique({
          where: {
            requestId,
          },
        });

        if (existingTransfer) {
          if (
            existingTransfer.senderId !== senderId ||
            existingTransfer.recipientId !== recipientId ||
            !existingTransfer.amount.equals(normalizedAmount) ||
            existingTransfer.note !== normalizedNote
          ) {
            return buildSendFailure(
              "invalid-request",
              "This transfer request has already been used.",
              409,
            );
          }

          const [sender, recipient] = await Promise.all([
            tx.student.findUnique({
              where: {
                id: senderId,
              },
              select: STUDENT_BALANCE_SELECT,
            }),
            tx.student.findUnique({
              where: {
                id: recipientId,
              },
              select: STUDENT_BALANCE_SELECT,
            }),
          ]);

          if (!sender || !recipient) {
            return buildSendFailure(
              "recipient-not-found",
              "Recipient could not be found.",
              404,
            );
          }

          return {
            ok: true,
            duplicated: true,
            transfer: formatTransfer(existingTransfer),
            senderBalance: Number(sender.flexBalance),
            recipientBalance: Number(recipient.flexBalance),
          };
        }

        const [sender, recipient] = await Promise.all([
          tx.student.findUnique({
            where: {
              id: senderId,
            },
            select: {
              id: true,
              status: true,
              flexBalance: true,
              pinHash: true,
            },
          }),
          tx.student.findUnique({
            where: {
              id: recipientId,
            },
            select: {
              id: true,
              status: true,
              flexBalance: true,
            },
          }),
        ]);

        if (!sender || sender.status !== "active") {
          return buildSendFailure(
            "invalid-request",
            "Authenticated sender is invalid.",
            401,
          );
        }

        if (!recipient || recipient.status !== "active") {
          return buildSendFailure(
            "recipient-not-found",
            "Recipient could not be found.",
            404,
          );
        }

        if (!sender.pinHash) {
          return buildSendFailure(
            "pin-not-set",
            "You must finish onboarding and set a PIN before sending money.",
            400,
          );
        }

        const pinMatches = await bcrypt.compare(pin, sender.pinHash);

        if (!pinMatches) {
          return buildSendFailure(
            "invalid-pin",
            "The PIN you entered is incorrect.",
            401,
          );
        }

        const debitedSender = await tx.student.updateMany({
          where: {
            id: senderId,
            flexBalance: {
              gte: normalizedAmount,
            },
          },
          data: {
            flexBalance: {
              decrement: normalizedAmount,
            },
          },
        });

        if (debitedSender.count !== 1) {
          return buildSendFailure(
            "insufficient-balance",
            "You do not have enough Flex balance for this transfer.",
            400,
          );
        }

        await tx.student.update({
          where: {
            id: recipientId,
          },
          data: {
            flexBalance: {
              increment: normalizedAmount,
            },
          },
        });

        const transfer = await tx.transfer.create({
          data: {
            requestId,
            senderId,
            recipientId,
            amount: normalizedAmount,
            note: normalizedNote,
          },
        });

        await tx.spendingTransaction.create({
          data: {
            studentId: senderId,
            amount: normalizedAmount,
            category: TRANSFER_SPENDING_CATEGORY,
          },
        });

        const [updatedSender, updatedRecipient] = await Promise.all([
          tx.student.findUnique({
            where: {
              id: senderId,
            },
            select: STUDENT_BALANCE_SELECT,
          }),
          tx.student.findUnique({
            where: {
              id: recipientId,
            },
            select: STUDENT_BALANCE_SELECT,
          }),
        ]);

        if (!updatedSender || !updatedRecipient) {
          throw new Error("Transfer completed but balances could not be reloaded.");
        }

        return {
          ok: true,
          duplicated: false,
          transfer: formatTransfer(transfer),
          senderBalance: Number(updatedSender.flexBalance),
          recipientBalance: Number(updatedRecipient.flexBalance),
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );

    if (result.ok && !result.duplicated) {
      const sender = await db.student.findUnique({
        where: {
          id: senderId,
        },
        select: {
          firstName: true,
          lastName: true,
        },
      });

      if (sender) {
        await notifyTransferReceived(
          recipientId,
          `${sender.firstName} ${sender.lastName}`,
          amount,
        );
      }

      await checkAndNotify({
        studentId: senderId,
        transactionAmount: amount,
      });
    }

    return result;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existingTransfer = await db.transfer.findUnique({
        where: {
          requestId,
        },
      });

      if (existingTransfer) {
        return buildExistingTransferSuccess(existingTransfer);
      }
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      return buildSendFailure(
        "invalid-request",
        "Transfer could not be completed safely. Please try again.",
        409,
      );
    }

    throw error;
  }
}

export async function createPaymentRequest({
  requesterId,
  recipientId,
  amount,
  reason,
  requestKey,
}: CreatePaymentRequestInput): Promise<CreatePaymentRequestResult> {
  await cleanupExpiredRequests();

  if (
    !requesterId.trim() ||
    !recipientId.trim() ||
    !requestKey.trim() ||
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    typeof reason !== "string"
  ) {
    return buildRequestFailure("invalid-request", "Malformed request money request.", 400);
  }

  if (requesterId === recipientId) {
    return buildRequestFailure("self-request", "You cannot request money from yourself.", 400);
  }

  if (amount <= 0 || !hasAtMostTwoDecimals(amount)) {
    return buildRequestFailure(
      "invalid-amount",
      "Amount must be a positive number with at most two decimals.",
      400,
    );
  }

  if (amount < MIN_TRANSFER_AMOUNT) {
    return buildRequestFailure(
      "minimum-amount",
      `Amount must be at least ${MIN_TRANSFER_AMOUNT} Flex dollars.`,
      400,
    );
  }

  const normalizedReason = normalizeRequiredReason(reason);

  if (!normalizedReason) {
    return buildRequestFailure("reason-required", "A reason is required for this request.", 400);
  }

  const normalizedAmount = new Prisma.Decimal(amount.toFixed(2));
  const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS);

  try {
    const result = await db.$transaction(
      async (tx): Promise<CreatePaymentRequestResult> => {
        const existingRequest = await tx.paymentRequest.findUnique({
          where: {
            requestKey,
          },
        });

        if (existingRequest) {
          if (
            existingRequest.requesterId !== requesterId ||
            existingRequest.recipientId !== recipientId ||
            !existingRequest.amount.equals(normalizedAmount) ||
            existingRequest.reason !== normalizedReason ||
            existingRequest.status !== PaymentRequestStatus.PENDING
          ) {
            return buildRequestFailure(
              "invalid-request",
              "This request submission has already been used.",
              409,
            );
          }

          if (existingRequest.expiresAt.getTime() <= Date.now()) {
            await tx.paymentRequest.delete({
              where: {
                id: existingRequest.id,
              },
            });

            return buildRequestFailure(
              "request-expired",
              "This payment request has expired.",
              410,
            );
          }

          return buildExistingPaymentRequestSuccess(existingRequest);
        }

        const [requester, recipient] = await Promise.all([
          tx.student.findUnique({
            where: {
              id: requesterId,
            },
            select: {
              id: true,
              status: true,
            },
          }),
          tx.student.findUnique({
            where: {
              id: recipientId,
            },
            select: {
              id: true,
              status: true,
            },
          }),
        ]);

        if (!requester || requester.status !== "active") {
          return buildRequestFailure(
            "invalid-request",
            "Authenticated requester is invalid.",
            401,
          );
        }

        if (!recipient || recipient.status !== "active") {
          return buildRequestFailure(
            "recipient-not-found",
            "Recipient could not be found.",
            404,
          );
        }

        const request = await tx.paymentRequest.create({
          data: {
            requestKey,
            requesterId,
            recipientId,
            amount: normalizedAmount,
            reason: normalizedReason,
            expiresAt,
          },
        });

        return {
          ok: true,
          duplicated: false,
          request: formatPaymentRequest(request),
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );

    return result;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existingRequest = await db.paymentRequest.findUnique({
        where: {
          requestKey,
        },
      });

      if (existingRequest) {
        return buildExistingPaymentRequestSuccess(existingRequest);
      }
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      return buildRequestFailure(
        "invalid-request",
        "Request could not be completed safely. Please try again.",
        409,
      );
    }

    throw error;
  }
}

export async function acceptPaymentRequest({
  requestId,
  recipientId,
  pin,
}: AcceptPaymentRequestInput): Promise<AcceptPaymentRequestResult> {
  await cleanupExpiredRequests();

  if (!requestId.trim() || !recipientId.trim() || typeof pin !== "string") {
    return buildRequestFailure("invalid-request", "Malformed accept request.", 400);
  }

  if (!PIN_PATTERN.test(pin)) {
    return buildRequestFailure("invalid-pin", "PIN must be a 4-digit number.", 400);
  }

  try {
    const result = await db.$transaction(
      async (tx): Promise<AcceptPaymentRequestResult> => {
        const request = await tx.paymentRequest.findUnique({
          where: {
            id: requestId,
          },
        });

      if (!request || request.recipientId !== recipientId) {
        return buildRequestFailure(
          "request-not-found",
          "Payment request could not be found.",
          404,
        );
      }

      if (request.expiresAt.getTime() <= Date.now()) {
        await tx.paymentRequest.delete({
          where: {
            id: request.id,
          },
        });

        return buildRequestFailure(
          "request-expired",
          "This payment request has expired.",
          410,
        );
      }

      if (request.status !== PaymentRequestStatus.PENDING) {
        return buildRequestFailure(
          "request-already-handled",
          "This payment request has already been handled.",
          409,
        );
      }

      const [requester, recipient] = await Promise.all([
        tx.student.findUnique({
          where: {
            id: request.requesterId,
          },
          select: {
            id: true,
            status: true,
            flexBalance: true,
          },
        }),
        tx.student.findUnique({
          where: {
            id: recipientId,
          },
          select: {
            id: true,
            status: true,
            flexBalance: true,
            pinHash: true,
          },
        }),
      ]);

      if (!requester || requester.status !== "active") {
        return buildRequestFailure(
          "request-not-found",
          "The requester could not be found.",
          404,
        );
      }

      if (!recipient || recipient.status !== "active") {
        return buildRequestFailure(
          "invalid-request",
          "Authenticated recipient is invalid.",
          401,
        );
      }

      if (!recipient.pinHash) {
        return buildRequestFailure(
          "pin-not-set",
          "You must set a PIN before accepting a payment request.",
          400,
        );
      }

      const pinMatches = await bcrypt.compare(pin, recipient.pinHash);

      if (!pinMatches) {
        return buildRequestFailure(
          "invalid-pin",
          "The PIN you entered is incorrect.",
          401,
        );
      }

      const dailyLimitFailure = await validateDailySendingLimit({
        amount: request.amount,
        studentId: recipientId,
        tx,
      });

      if (dailyLimitFailure) {
        return dailyLimitFailure;
      }

      const debitedRecipient = await tx.student.updateMany({
        where: {
          id: recipientId,
          flexBalance: {
            gte: request.amount,
          },
        },
        data: {
          flexBalance: {
            decrement: request.amount,
          },
        },
      });

      if (debitedRecipient.count !== 1) {
        return buildRequestFailure(
          "insufficient-balance",
          "You do not have enough Flex balance to accept this request.",
          400,
        );
      }

      await tx.student.update({
        where: {
          id: request.requesterId,
        },
        data: {
          flexBalance: {
            increment: request.amount,
          },
        },
      });

      const transfer = await tx.transfer.create({
        data: {
          requestId: `payment-request:${request.id}`,
          senderId: recipientId,
          recipientId: request.requesterId,
          amount: request.amount,
          note: request.reason,
        },
      });

      await tx.paymentRequest.update({
        where: {
          id: request.id,
        },
        data: {
          status: PaymentRequestStatus.ACCEPTED,
        },
      });

      const updatedRecipient = await tx.student.findUnique({
        where: {
          id: recipientId,
        },
        select: STUDENT_BALANCE_SELECT,
      });

      if (!updatedRecipient) {
        throw new Error("Updated payer balance could not be loaded.");
      }

      return {
        ok: true,
        transfer: formatTransfer(transfer),
        payerBalance: Number(updatedRecipient.flexBalance),
      };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );

    return result;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === "P2002" || error.code === "P2034")
    ) {
      return buildRequestFailure(
        "request-already-handled",
        "This payment request has already been handled. Refresh and try again.",
        409,
      );
    }

    throw error;
  }
}

export async function rejectPaymentRequest({
  requestId,
  recipientId,
}: RejectPaymentRequestInput): Promise<RejectPaymentRequestResult> {
  await cleanupExpiredRequests();

  if (!requestId.trim() || !recipientId.trim()) {
    return buildRequestFailure("invalid-request", "Malformed reject request.", 400);
  }

  const request = await db.paymentRequest.findUnique({
    where: {
      id: requestId,
    },
  });

  if (!request || request.recipientId !== recipientId) {
    return buildRequestFailure(
      "request-not-found",
      "Payment request could not be found.",
      404,
    );
  }

  if (request.expiresAt.getTime() <= Date.now()) {
    await db.paymentRequest.delete({
      where: {
        id: request.id,
      },
    });

    return buildRequestFailure(
      "request-expired",
      "This payment request has expired.",
      410,
    );
  }

  if (request.status !== PaymentRequestStatus.PENDING) {
    return buildRequestFailure(
      "request-already-handled",
      "This payment request has already been handled.",
      409,
    );
  }

  await db.paymentRequest.delete({
    where: {
      id: request.id,
    },
  });

  return {
    ok: true,
    deletedRequestId: request.id,
  };
}
