import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth";
import { addTransaction, listTransactions } from "../transactions/service";

export const transactionsRouter = Router();

transactionsRouter.use(requireAuth);

transactionsRouter.get("/", async (req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const rawLimit = req.query.limit;
    const limit =
      typeof rawLimit === "string" ? Math.min(parseInt(rawLimit, 10), 50) : 20;
    const transactions = await listTransactions(
      student.id,
      Number.isNaN(limit) ? 20 : limit,
    );

    res.json({ transactions });
  } catch (error) {
    next(error);
  }
});

transactionsRouter.post("/add", async (req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const { amount, category } = req.body as {
      amount?: number;
      category?: string;
    };

    const result = await addTransaction({
      studentId: student.id,
      amount: typeof amount === "number" ? amount : Number.NaN,
      category: typeof category === "string" ? category : "",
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
