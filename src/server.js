import { loadConfig } from "./config/env.js";
import { createApp } from "./app.js";

const config = loadConfig();
const server = createApp(config);

server.listen(config.port, () => {
  console.log(
    `[${config.appName}] listening on http://localhost:${config.port} (${config.nodeEnv})`
  );
});

/**
 * Gracefully close open connections when Docker or the OS sends a stop signal.
 */
function shutdown(signal) {
  console.log(`\nReceived ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
  // Close idle keep-alive sockets immediately while letting active requests finish
  server.closeIdleConnections?.();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
