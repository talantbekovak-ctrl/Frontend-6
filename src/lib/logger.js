import pino from "pino";

export function createLogger(config) {
  return pino({
    level: config.nodeEnv === "production" ? "info" : "debug",
    base: undefined,
    timestamp: pino.stdTimeFunctions.isoTime,
  });
}
