import { sendJson } from "../middleware/errorHandler.js";

/**
 * GET /health
 * Used by Docker HEALTHCHECK, Jenkins smoke tests, and load balancers
 * to verify the service is alive and responding.
 */
export function healthHandler(_req, res) {
  sendJson(res, 200, {
    status: "ok",
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
}
