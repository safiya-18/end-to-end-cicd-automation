/**
 * Writes a JSON response with consistent headers and status code.
 */
export function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders
  });
  res.end(body);
}

/**
 * Handles requests to unknown URLs with a standard 404 JSON payload.
 */
export function handleNotFound(req, res) {
  sendJson(res, 404, {
    error: "Not Found",
    message: `Route ${req.method} ${req.url} does not exist`
  });
}

/**
 * Handles requests using an unsupported HTTP method on a known route.
 */
export function handleMethodNotAllowed(req, res, allowedMethods) {
  sendJson(
    res,
    405,
    {
      error: "Method Not Allowed",
      message: `${req.method} is not allowed on ${req.url}`
    },
    { Allow: allowedMethods.join(", ") }
  );
}

/**
 * Centralized error handler so unexpected exceptions never crash the server
 * or leak internal stack traces in production.
 */
export function handleError(err, res, nodeEnv = "development") {
  const statusCode = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
  const isServerError = statusCode >= 500;

  if (isServerError) {
    console.error("[error]", err);
  }

  const payload = {
    error: isServerError ? "Internal Server Error" : err.message || "Request Error"
  };

  // Expose details only outside production to aid local debugging
  if (nodeEnv !== "production" && err?.message) {
    payload.message = err.message;
  }

  if (!res.writableEnded) {
    sendJson(res, statusCode, payload);
  }
}
