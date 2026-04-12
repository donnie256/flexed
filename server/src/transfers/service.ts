import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";
import { Prisma, type Transfer } from "@prisma/client";
import { db } from "../lib/db";
import {
  checkAndNotify,
  notifyTransferReceived,
} from "../notifications/service";

const MIN_SEND_AMOUNT = 5;
const PIN_PATTERN = /^\d{4}$/;
const TRANSFER_SPENDING_CATEGORY = "Peer Transfer";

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

export type SendMoneySuccess = {
  ok: true;
  duplicated: boolean;
  transfer: {
    id: string;
    requestId: string;
    senderId: string;
    recipientId: string;
    amount: number;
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
};

function formatTransfer(transfer: Transfer) {
  return {
    id: transfer.id,
    requestId: transfer.requestId,
    senderId: transfer.senderId,
    recipientId: transfer.recipientId,
    amount: Number(transfer.amount),
    createdAt: transfer.createdAt.toISOString(),
    type: "SEND" as const,
  };
}

function hasAtMostTwoDecimals(amount: number) {
  return Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-8;
}

function buildFailure(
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

async function buildExistingTransferSuccess(transfer: Transfer): Promise<SendMoneySuccess> {
  const [sender, recipient] = await Promise.all([
    db.student.findUnique({
      where: {
        id: transfer.senderId,
      },
      select: {
        flexBalance: true,
      },
    }),
    db.student.findUnique({
      where: {
        id: transfer.recipientId,
      },
      select: {
        flexBalance: true,
      },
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

export type TransferHistoryEntry = {
  id: string;
  type: "sent" | "received";
  amount: number;
  counterpartyName: string;
  createdAt: string;
};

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

  return transfers.map((t) => {
    const isSender = t.senderId === studentId;
    const counterparty = isSender ? t.recipient : t.sender;
    return {
      id: t.id,
      type: isSender ? ("sent" as const) : ("received" as const),
      amount: Number(t.amount),
      counterpartyName: `${counterparty.firstName} ${counterparty.lastName}`,
      createdAt: t.createdAt.toISOString(),
    };
  });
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
}: SendMoneyInput): Promise<SendMoneyResult> {
  if (
    !senderId.trim() ||
    !recipientId.trim() ||
    !requestId.trim() ||
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    typeof pin !== "string"
  ) {
    return buildFailure("invalid-request", "Malformed send money request.", 400);
  }

  if (senderId === recipientId) {
    return buildFailure("self-transfer", "You cannot send money to yourself.", 400);
  }

  if (amount <= 0 || !hasAtMostTwoDecimals(amount)) {
    return buildFailure(
      "invalid-amount",
      "Amount must be a positive number with at most two decimals.",
      400,
    );
  }

  if (amount < MIN_SEND_AMOUNT) {
    return buildFailure(
      "minimum-amount",
      `Amount must be at least ${MIN_SEND_AMOUNT} Flex dollars.`,
      400,
    );
  }

  if (!PIN_PATTERN.test(pin)) {
    return buildFailure("invalid-pin", "PIN must be a 4-digit number.", 400);
  }

  const normalizedAmount = new Prisma.Decimal(amount.toFixed(2));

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
            !existingTransfer.amount.equals(normalizedAmount)
          ) {
            return buildFailure(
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
              select: {
                flexBalance: true,
              },
            }),
            tx.student.findUnique({
              where: {
                id: recipientId,
              },
              select: {
                flexBalance: true,
              },
            }),
          ]);

          if (!sender || !recipient) {
            return buildFailure(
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
          return buildFailure("invalid-request", "Authenticated sender is invalid.", 401);
        }

        if (!recipient || recipient.status !== "active") {
          return buildFailure(
            "recipient-not-found",
            "Recipient could not be found.",
            404,
          );
        }

        if (!sender.pinHash) {
          return buildFailure(
            "pin-not-set",
            "You must finish onboarding and set a PIN before sending money.",
            400,
          );
        }

        const pinMatches = await bcrypt.compare(pin, sender.pinHash);

        if (!pinMatches) {
          return buildFailure("invalid-pin", "The PIN you entered is incorrect.", 401);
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
          return buildFailure(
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
            select: {
              flexBalance: true,
            },
          }),
          tx.student.findUnique({
            where: {
              id: recipientId,
            },
            select: {
              flexBalance: true,
            },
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
      return buildFailure(
        "invalid-request",
        "Transfer could not be completed safely. Please try again.",
        409,
      );
    }

    throw error;
  }
}
