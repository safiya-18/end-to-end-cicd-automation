/**
 * Reads and validates environment configuration.
 * Keeping config in one module avoids scattered process.env lookups
 * and catches invalid ports at startup instead of failing silently.
 */
export function loadConfig(env = process.env) {
  const rawPort = env.PORT ?? "3000";
  const port = Number(rawPort);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT "${rawPort}". Expected an integer between 1 and 65535.`);
  }

  return {
    nodeEnv: env.NODE_ENV || "development",
    port,
    appName: env.APP_NAME || "cicd-automation-platform",
    appVersion: env.APP_VERSION || "0.1.0"
  };
}
