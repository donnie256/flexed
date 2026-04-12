import { Router } from "express";
import { buildInsights } from "../insights/service";
import { requireAuth } from "../middleware/requireAuth";

export const insightsRouter = Router();

insightsRouter.use(requireAuth);

insightsRouter.get("/", async (_req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const insights = await buildInsights(student.id);
    res.json(insights);
  } catch (error) {
    next(error);
  }
});
