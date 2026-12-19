# Learning Notes

A beginner-friendly journal of DevOps concepts encountered in this project.

## Phase 1: Foundation & Standards
- **Why `.gitignore` and `.env.example`?**
  Real passwords, API keys, and local settings belong in `.env` (which `.gitignore` blocks from ever being uploaded to GitHub). `.env.example` safely shows other developers *which* variables they need without exposing real values.
- **Why Technical Decision Records (ADRs)?**
  Teams forget *why* they picked Tool A over Tool B six months later. An ADR is a 1-page note recording the context, choice, and trade-offs.
- **Why Conventional Commits?**
  Prefixing commits with `feat:`, `fix:`, `ci:`, or `docs:` makes Git history readable at a glance and allows tools to auto-generate changelogs.

## Phase 2: Node.js Application & Automated Testing
- **Why ES Modules (`"type": "module"`)?**
  Modern JavaScript uses `import` and `export` natively. Setting `"type": "module"` in `package.json` lets Node.js use standard ES modules without extra build tools.
- **Why built-in `node:http` instead of a framework?**
  Using Node's built-in `http` server keeps runtime dependencies at zero, makes Docker images smaller, and teaches how URLs, HTTP methods, status codes (`200`, `404`, `405`, `500`), and JSON headers work directly.
- **Why separate `createApp()` (`app.js`) from `server.js`?**
  If `app.js` immediately called `server.listen(3000)`, running tests while your dev server is open would fail with "port already in use". Separating `createApp()` lets tests bind to port `0`, asking the OS for any free temporary port.
- **Why `node:test` and ESLint?**
  `node:test` is built into Node.js (zero extra test runner packages) and runs both fast unit tests (testing functions in isolation) and integration tests (making real `fetch()` HTTP calls). ESLint catches unused variables and syntax bugs before code ever reaches Jenkins.

## Phase 2 Review Fixes (Hardening & Edge Cases)
- **Malformed URLs (`400 Bad Request` vs `500`):**
  Wrapping `new URL()` in a `try/catch` ensures invalid client input (like `OPTIONS *`) returns `400 Bad Request` instead of being treated as a server bug (`500`).
- **Idle Keep-Alive Sockets (`server.closeIdleConnections()`):**
  HTTP/1.1 keeps TCP connections open for reuse. Calling `server.closeIdleConnections()` during shutdown closes unused sockets immediately so Docker containers stop quickly without cutting off active requests.
- **Dependency Major Versions (ESLint `9.39.5` vs `10.17.0`):**
  `eslint@9.39.5` is the final 9.x maintenance release (now deprecated in favor of `10.17.0`). Since it has 0 vulnerabilities and is only a devDependency, keeping 9.x avoids an unnecessary major-version upgrade during Phase 2.
