import http from "node:http";
import { healthHandler } from "./routes/health.js";
import { createInfoHandler } from "./routes/info.js";
import {
  handleError,
  handleMethodNotAllowed,
  handleNotFound
} from "./middleware/errorHandler.js";

/**
 * Creates the HTTP server without binding to a port.
 * Separating app creation from server.listen() lets integration tests
 * bind to port 0 (an OS-assigned free port) without conflicts.
 */
export function createApp(config, extraRoutes = {}) {
  const routes = {
    "/health": { GET: healthHandler },
    "/api/info": { GET: createInfoHandler(config) },
    ...extraRoutes
  };

  return http.createServer(async (req, res) => {
    try {
      // Parse pathname cleanly, ignoring any query string (e.g., /health?verbose=1)
      let url;
      try {
        url = new URL(req.url || "/", "http://localhost");
      } catch {
        const err = new Error("Invalid request URL");
        err.statusCode = 400;
        throw err;
      }
      const routeMethods = routes[url.pathname];

      if (!routeMethods) {
        handleNotFound(req, res);
        return;
      }

      const handler = routeMethods[req.method];
      if (!handler) {
        handleMethodNotAllowed(req, res, Object.keys(routeMethods));
        return;
      }

      await handler(req, res);
    } catch (err) {
      handleError(err, res, config.nodeEnv);
    }
  });
}
