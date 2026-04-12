import { Prisma, RequestStatus } from "@prisma/client";
import { db } from "../lib/db";
import { serializeRequest } from "../lib/serializers";
import { notifyRequestCreated } from "../notifications/service";

type CreateRequestInput = {
  senderId: string;
  receiverId: string;
  amount: number;
};

export type CreateRequestResult =
  | {
      ok: true;
      request: ReturnType<typeof serializeRequest>;
    }
  | {
      ok: false;
      status: number;
      error: string;
      code:
        | "invalid-request"
        | "self-request"
        | "invalid-amount"
        | "recipient-not-found";
    };

function hasAtMostTwoDecimals(amount: number) {
  return Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-8;
}

export async function createRequest({
  senderId,
  receiverId,
  amount,
}: CreateRequestInput): Promise<CreateRequestResult> {
  if (!senderId.trim() || !receiverId.trim() || !Number.isFinite(amount)) {
    return {
      ok: false,
      status: 400,
      code: "invalid-request",
      error: "Malformed request payload.",
    };
  }

  if (senderId === receiverId) {
    return {
      ok: false,
      status: 400,
      code: "self-request",
      error: "You cannot request Flex from yourself.",
    };
  }

  if (amount <= 0 || !hasAtMostTwoDecimals(amount)) {
    return {
      ok: false,
      status: 400,
      code: "invalid-amount",
      error: "Request amount must be a positive value with at most two decimals.",
    };
  }

  const recipient = await db.student.findUnique({
    where: {
      id: receiverId,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!recipient || recipient.status !== "active") {
    return {
      ok: false,
      status: 404,
      code: "recipient-not-found",
      error: "Recipient could not be found.",
    };
  }

  const sender = await db.student.findUnique({
    where: {
      id: senderId,
    },
    select: {
      firstName: true,
      lastName: true,
    },
  });

  if (!sender) {
    return {
      ok: false,
      status: 401,
      code: "invalid-request",
      error: "Authenticated sender is invalid.",
    };
  }

  const request = await db.moneyRequest.create({
    data: {
      senderId,
      receiverId,
      amount: new Prisma.Decimal(amount.toFixed(2)),
      status: RequestStatus.PENDING,
    },
  });

  await notifyRequestCreated(
    receiverId,
    `${sender.firstName} ${sender.lastName}`,
    amount,
  );

  return {
    ok: true,
    request: serializeRequest(request),
  };
}
