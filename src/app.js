import express from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { randomUUID } from "crypto";
import { createAuthRoutes } from "./routes/authRoutes.js";
import { createUserRoutes } from "./routes/userRoutes.js";
import { createTaskRoutes } from "./routes/taskRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

/**
 * @param {any} config
 * @param {import("pino").Logger} logger
 */
export function createApp(config, logger) {
  const app = express();
  app.disable("x-powered-by");

  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => {
        const h = req.headers["x-request-id"];
        return typeof h === "string" && h.length > 0 ? h : randomUUID();
      },
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return "error";
        if (res.statusCode >= 400) return "warn";
        return "info";
      },
      serializers: {
        req(req) {
          return { id: req.id, method: req.method, url: req.url };
        },
        res(res) {
          return { statusCode: res.statusCode };
        },
      },
    }),
  );

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/auth", createAuthRoutes(config));
  app.use("/users", createUserRoutes(config));
  app.use("/tasks", createTaskRoutes(config));

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  app.use(errorHandler(logger));
  return app;
}
