import { sendJson } from "../middleware/errorHandler.js";

/**
 * GET /api/info
 * Returns non-sensitive runtime metadata (name, version, environment, Node version)
 * so deployments can be verified at a glance.
 */
export function createInfoHandler(config) {
  return function infoHandler(_req, res) {
    sendJson(res, 200, {
      name: config.appName,
      version: config.appVersion,
      environment: config.nodeEnv,
      nodeVersion: process.version
    });
  };
}
