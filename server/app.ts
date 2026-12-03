import express, { type Express } from "express";
import { sessionMiddleware } from "./middleware/session";
import { healthRouter } from "./routes/health";
import { authRouter } from "./routes/auth";
import { notificationsRouter } from "./routes/notifications";
import { resumesRouter } from "./routes/resumes";
import { exportsRouter } from "./routes/exports";
import { assistantRouter } from "./routes/assistant";
import { roadmapsRouter } from "./routes/roadmaps";
import { atsRouter } from "./routes/ats";
import { portfolioRouter } from "./routes/portfolio";
import { resumeBuilderRouter } from "./routes/resume-builder";
import { accountRouter } from "./routes/account";
import { aiToolsRouter } from "./routes/ai-tools";
import { candidateRouter } from "./routes/candidate";
import { hrRouter } from "./routes/hr";

/**
 * Builds the HireRank API server.
 *
 * This is the "backend" half of the split deployment: it runs on Render and owns
 * every REST endpoint, while the Next.js app on Vercel owns pages and calls this
 * server for anything that mutates state.
 *
 * The whole `src/services/**` layer is imported as-is — no business logic is
 * duplicated here. The only reason this can work is `src/lib/request-context.ts`,
 * which gives the service layer a session in a plain Node process.
 */
export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "12mb" }));
  app.use(express.urlencoded({ extended: true, limit: "12mb" }));

  // CORS. The browser normally talks only to Vercel, which proxies here
  // server-to-server, so this is a safety net for direct calls and local dev.
  const allowedOrigin = process.env.ALLOWED_ORIGIN;
  app.use((req, res, next) => {
    if (allowedOrigin) res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(sessionMiddleware);

  app.get("/", (_req, res) => {
    res.json({ service: "hirerank-api", status: "ok", docs: "/api/health" });
  });

  app.use("/api/health", healthRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/notifications", notificationsRouter);
  app.use("/api/resumes", resumesRouter);
  app.use("/api", exportsRouter);
  app.use("/api/assistant", assistantRouter);
  app.use("/api/roadmaps", roadmapsRouter);
  app.use("/api/ats", atsRouter);
  app.use("/api/portfolio", portfolioRouter);
  app.use("/api/resume-builder", resumeBuilderRouter);
  app.use("/api/account", accountRouter);
  app.use("/api/ai-tools", aiToolsRouter);
  app.use("/api/candidate", candidateRouter);
  app.use("/api/hr", hrRouter);

  // 404 for anything unmatched.
  app.use((_req, res) => {
    res.status(404).json({ ok: false, error: "Not found." });
  });

  // Last-resort error handler.
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error("[api] unhandled error:", err);
    res.status(500).json({ ok: false, error: "Internal server error." });
  });

  return app;
}