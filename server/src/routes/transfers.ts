import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth";
import {
  acceptPaymentRequest,
  createPaymentRequest,
  listTopFriends,
  listPendingPaymentRequests,
  listTransferHistory,
  rejectPaymentRequest,
  searchRecipients,
  sendMoney,
} from "../transfers/service";

export const transfersRouter = Router();

transfersRouter.use(requireAuth);

transfersRouter.get("/top-friends", async (_req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const friends = await listTopFriends(student.id);

    res.json({ friends });
  } catch (error) {
    next(error);
  }
});

transfersRouter.get("/history", async (req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const rawLimit = req.query.limit;
    const limit =
      typeof rawLimit === "string" ? Math.min(parseInt(rawLimit, 10), 50) : 20;
    const history = await listTransferHistory(student.id, Number.isNaN(limit) ? 20 : limit);
    res.json({ history });
  } catch (error) {
    next(error);
  }
});

transfersRouter.get("/requests/pending", async (_req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const pending = await listPendingPaymentRequests(student.id);
    res.json(pending);
  } catch (error) {
    next(error);
  }
});

transfersRouter.get("/search", async (req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const query = typeof req.query.q === "string" ? req.query.q : "";
    const recipients = await searchRecipients(student.id, query);

    res.json({ recipients });
  } catch (error) {
    next(error);
  }
});

transfersRouter.post("/requests", async (req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const { recipientId, amount, reason, requestKey } = req.body as {
      recipientId?: string;
      amount?: number;
      reason?: string;
      requestKey?: string;
    };

    const result = await createPaymentRequest({
      requesterId: student.id,
      recipientId: typeof recipientId === "string" ? recipientId : "",
      amount: typeof amount === "number" ? amount : Number.NaN,
      reason: typeof reason === "string" ? reason : "",
      requestKey: typeof requestKey === "string" ? requestKey : "",
    });

    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        code: result.code,
        error: result.error,
      });
      return;
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
});

transfersRouter.post("/requests/:requestId/accept", async (req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const requestId =
      typeof req.params.requestId === "string" ? req.params.requestId : "";
    const { pin } = req.body as { pin?: string };

    const result = await acceptPaymentRequest({
      requestId,
      recipientId: student.id,
      pin: typeof pin === "string" ? pin : "",
    });

    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        code: result.code,
        error: result.error,
      });
      return;
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
});

transfersRouter.post("/requests/:requestId/reject", async (req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const requestId =
      typeof req.params.requestId === "string" ? req.params.requestId : "";

    const result = await rejectPaymentRequest({
      requestId,
      recipientId: student.id,
    });

    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        code: result.code,
        error: result.error,
      });
      return;
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
});

transfersRouter.post("/send", async (req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const { recipientId, amount, pin, requestId, note } = req.body as {
      recipientId?: string;
      amount?: number;
      pin?: string;
      requestId?: string;
      note?: string;
    };

    const result = await sendMoney({
      senderId: student.id,
      recipientId: typeof recipientId === "string" ? recipientId : "",
      amount: typeof amount === "number" ? amount : Number.NaN,
      pin: typeof pin === "string" ? pin : "",
      requestId: typeof requestId === "string" ? requestId : "",
      note: typeof note === "string" ? note : "",
    });

    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        code: result.code,
        error: result.error,
      });
      return;
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
});
