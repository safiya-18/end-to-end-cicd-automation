# Phase 2 Plan: Node.js Application & Automated Testing

- **Branch:** `feat/nodejs-api`
- **Goal:** Build a modular, zero-runtime-dependency Node.js HTTP API (`GET /health`, `GET /api/info`) with centralized error handling, ESLint, and automated unit + integration tests (`node:test`).

## Tasks
1. Initialize `package.json` (`"type": "module"`) and ESLint v9 flat config (`eslint.config.js`).
2. Implement `src/config/env.js` (environment & `PORT` validation).
3. Implement `src/middleware/errorHandler.js` (JSON error, `404`, and `405` responses).
4. Implement `src/routes/health.js` and `src/routes/info.js`.
5. Implement `src/app.js` (`createApp()`) and `src/server.js` (startup & graceful shutdown).
6. Write unit tests (`tests/unit/`) and integration tests (`tests/integration/`).
7. Verify with `npm run lint` and `npm test`.
8. Update docs (`README.md`, `docs/`) and GSD tracking (`STATE.md`, `ROADMAP.md`), then commit.
