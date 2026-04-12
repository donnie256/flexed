import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth";
import { getInsights } from "../insights/service";

export const insightsRouter = Router();

insightsRouter.use(requireAuth);

insightsRouter.get("/", async (_req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const insights = await getInsights(student.id);
    res.json(insights);
  } catch (error) {
    next(error);
  }
});
