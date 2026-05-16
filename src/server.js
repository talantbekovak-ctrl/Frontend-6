import { loadConfig } from "./config.js";
import { createLogger } from "./lib/logger.js";
import { createApp } from "./app.js";
import { connectMongo, disconnectMongo } from "./db/mongo.js";

const config = loadConfig();
const logger = createLogger(config);

await connectMongo(config.mongoUri);
logger.info("Connected to MongoDB");

const app = createApp(config, logger);

const server = app.listen(config.port, () => {
  logger.info({ port: config.port }, "Server listening");
});

async function shutdown(signal) {
  logger.info({ signal }, "Shutting down");
  await disconnectMongo();
  server.close(() => process.exit(0));
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
