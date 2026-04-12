import { Prisma } from "@prisma/client";
import { db } from "../lib/db";
import { serializeTransaction } from "../lib/serializers";
import { analyzeSpending } from "../insights/analyzeSpending";
import { checkAndNotify } from "../notifications/service";

const CATEGORY_ALIASES: Record<string, string> = {
  dining: "Dining Hall",
  "dining hall": "Dining Hall",
  coffee: "Coffee Shops",
  "coffee shop": "Coffee Shops",
  "coffee shops": "Coffee Shops",
  cafe: "Coffee Shops",
  bookstore: "Campus Store",
  store: "Campus Store",
  "campus store": "Campus Store",
  snacks: "Snacks",
  grocery: "Groceries",
};

type AddTransactionInput = {
  studentId: string;
  amount: number;
  category: string;
};

export type AddTransactionResult =
  | {
      ok: true;
      transaction: ReturnType<typeof serializeTransaction>;
      flexBalance: number;
      analysis: ReturnType<typeof analyzeSpending>;
      createdNotifications: Awaited<ReturnType<typeof checkAndNotify>>;
    }
  | {
      ok: false;
      status: number;
      error: string;
      code:
        | "invalid-request"
        | "invalid-amount"
        | "invalid-category"
        | "insufficient-balance";
    };

function roundCurrency(value: number) {
  return Math.round(value * 100) / 100;
}

function getRecentWindowStart() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - 6);
  return date;
}

function hasAtMostTwoDecimals(amount: number) {
  return Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-8;
}

function normalizeCategory(category: string) {
  const normalized = category.trim().toLowerCase();

  if (!normalized) {
    return "";
  }

  return (
    CATEGORY_ALIASES[normalized] ??
    normalized
      .split(/\s+/)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

export async function addTransaction({
  studentId,
  amount,
  category,
}: AddTransactionInput): Promise<AddTransactionResult> {
  if (!studentId.trim() || !Number.isFinite(amount) || typeof category !== "string") {
    return {
      ok: false,
      status: 400,
      code: "invalid-request",
      error: "Malformed transaction request.",
    };
  }

  if (amount <= 0 || !hasAtMostTwoDecimals(amount)) {
    return {
      ok: false,
      status: 400,
      code: "invalid-amount",
      error: "Amount must be a positive value with at most two decimals.",
    };
  }

  const normalizedCategory = normalizeCategory(category);

  if (!normalizedCategory) {
    return {
      ok: false,
      status: 400,
      code: "invalid-category",
      error: "A spending category is required.",
    };
  }

  const normalizedAmount = new Prisma.Decimal(amount.toFixed(2));

  const result = await db.$transaction(
    async (tx) => {
      const debitedStudent = await tx.student.updateMany({
        where: {
          id: studentId,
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

      if (debitedStudent.count !== 1) {
        return {
          ok: false as const,
          status: 400,
          code: "insufficient-balance" as const,
          error: "You do not have enough Flex balance for this purchase.",
        };
      }

      const transaction = await tx.spendingTransaction.create({
        data: {
          studentId,
          amount: normalizedAmount,
          category: normalizedCategory,
        },
      });

      const [updatedStudent, recentTransactions] = await Promise.all([
        tx.student.findUnique({
          where: {
            id: studentId,
          },
          select: {
            flexBalance: true,
          },
        }),
        tx.spendingTransaction.findMany({
          where: {
            studentId,
            createdAt: {
              gte: getRecentWindowStart(),
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        }),
      ]);

      if (!updatedStudent) {
        throw new Error("Student could not be reloaded after transaction.");
      }

      return {
        ok: true as const,
        transaction: serializeTransaction(transaction),
        flexBalance: roundCurrency(Number(updatedStudent.flexBalance)),
        analysis: analyzeSpending(
          recentTransactions.map((entry) => ({
            amount: Number(entry.amount),
            createdAt: entry.createdAt,
          })),
          Number(updatedStudent.flexBalance),
        ),
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );

  if (!result.ok) {
    return result;
  }

  const createdNotifications = await checkAndNotify({
    studentId,
    transactionAmount: amount,
  });

  return {
    ...result,
    createdNotifications,
  };
}

export async function listTransactions(studentId: string, limit = 20) {
  const transactions = await db.spendingTransaction.findMany({
    where: {
      studentId,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: limit,
  });

  return transactions.map(serializeTransaction);
}
