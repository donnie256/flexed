import "dotenv/config";
import path from "node:path";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { authRouter } from "./routes/auth";
import { onboardingRouter } from "./routes/onboarding";
import { profileRouter } from "./routes/profile";
import { schoolsRouter } from "./routes/schools";
import { transfersRouter } from "./routes/transfers";
import { transactionsRouter } from "./routes/transactions";
import { insightsRouter } from "./routes/insights";
import { notificationsRouter } from "./routes/notifications";
import { requestsRouter } from "./routes/requests";

const app = express();

// ---------------------------------------------------------------------------
// CORS — allow the Vite dev server (and configured production origin) with
// credentials so cookies are forwarded correctly.
// ---------------------------------------------------------------------------

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
    credentials: true,
  }),
);

// ---------------------------------------------------------------------------
// Body / cookie parsing
// ---------------------------------------------------------------------------

app.use(express.json());
app.use(cookieParser());

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

app.use("/api/auth", authRouter);
app.use("/api/onboarding", onboardingRouter);
app.use("/api/profile", profileRouter);
app.use("/api/schools", schoolsRouter);
app.use("/api/transfers", transfersRouter);
app.use("/api/transactions", transactionsRouter);
app.use("/api/insights", insightsRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/requests", requestsRouter);

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Static frontend (production only)
// ---------------------------------------------------------------------------

if (process.env.NODE_ENV === "production") {
  const clientDist = path.join(__dirname, "../../client/dist");
  app.use(express.static(clientDist));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

// ---------------------------------------------------------------------------
// Global error handler
// ---------------------------------------------------------------------------

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error("Unhandled error:", err);
    res.status(500).json({ error: "Internal server error" });
  },
);

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

const PORT = Number(process.env.PORT ?? 3001);

app.listen(PORT, () => {
  console.log(`FLEXED server running on http://localhost:${PORT}`);
});
