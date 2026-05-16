import { ZodError } from "zod";
import { AppError } from "../errors/AppError.js";

/**
 * @param {import("pino").Logger} logger
 */
export function errorHandler(logger) {
  return (err, req, res, _next) => {
    if (res.headersSent) {
      return;
    }
    if (!(err instanceof AppError)) {
      logger.error(
        { err, method: req.method, path: req.originalUrl, requestId: req.id },
        "Unhandled error",
      );
    } else if (err.statusCode >= 500) {
      logger.error(
        { err, method: req.method, path: req.originalUrl, requestId: req.id },
        err.message,
      );
    }

    if (err instanceof ZodError) {
      return res.status(400).json({
        error: "Validation failed",
        details: err.flatten(),
      });
    }

    if (err instanceof AppError) {
      const body = { error: err.message };
      if (err.details) {
        body.details = err.details;
      }
      return res.status(err.statusCode).json(body);
    }

    if (err?.code === 11000) {
      return res.status(409).json({ error: "Conflict" });
    }

    if (err?.name === "CastError") {
      return res.status(400).json({ error: "Invalid id" });
    }

    return res.status(500).json({ error: "Internal server error" });
  };
}
