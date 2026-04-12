import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth";
import {
  listNotifications,
  markNotificationsRead,
} from "../notifications/service";

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

notificationsRouter.get("/", async (req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const rawLimit = req.query.limit;
    const limit =
      typeof rawLimit === "string" ? Math.min(parseInt(rawLimit, 10), 50) : 12;
    const payload = await listNotifications(
      student.id,
      Number.isNaN(limit) ? 12 : limit,
    );
    res.json(payload);
  } catch (error) {
    next(error);
  }
});

notificationsRouter.patch("/read", async (req, res, next) => {
  try {
    const student = res.locals.student as { id: string };
    const { ids } = req.body as { ids?: string[] };
    const payload = await markNotificationsRead(
      student.id,
      Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : undefined,
    );
    res.json(payload);
  } catch (error) {
    next(error);
  }
});
