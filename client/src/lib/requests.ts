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

export type PendingRequestsSummary = {
  sent: PendingPaymentRequest[];
  received: PendingPaymentRequest[];
};

export type CreatePaymentRequestResponse = {
  ok: true;
  duplicated: boolean;
  request: {
    id: string;
    amount: number;
    reason: string;
    createdAt: string;
    expiresAt: string;
    requesterId: string;
    recipientId: string;
    requestKey: string;
    status: "PENDING" | "ACCEPTED";
  };
};

export type AcceptPaymentRequestResponse = {
  ok: true;
  payerBalance: number;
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
};
