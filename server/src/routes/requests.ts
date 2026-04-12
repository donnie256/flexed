import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth";
import { createRequest } from "../requests/service";

export const requestsRouter = Router();

requestsRouter.use(requireAuth);

requestsRouter.post("/", async (req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const { receiverId, amount } = req.body as {
      receiverId?: string;
      amount?: number;
    };

    const result = await createRequest({
      senderId: student.id,
      receiverId: typeof receiverId === "string" ? receiverId : "",
      amount: typeof amount === "number" ? amount : Number.NaN,
    });

    if (!result.ok) {
      res.status(result.status).json(result);
      return;
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
});
