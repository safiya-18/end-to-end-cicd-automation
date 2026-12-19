# Requirements

## Functional Requirements
- **REQ-01 (Node.js Service):** A modular Node.js HTTP service exposing `/health` and `/api/info` endpoints with proper error handling and environment-based configuration.
- **REQ-02 (Automated Testing):** Unit and integration tests runnable via `npm test`, plus linting via `npm run lint`.
- **REQ-03 (Containerization):** Multi-stage `Dockerfile` running as a non-root user with a `HEALTHCHECK`, plus `docker-compose.yml` for local execution.
- **REQ-04 (CI Pipeline):** `Jenkinsfile` automating Checkout -> Install -> Lint -> Test -> Docker Build, connected to GitHub.
- **REQ-05 (CD & Verification):** Automated container deployment stage in `Jenkinsfile` with post-deploy healthcheck verification.
- **REQ-06 (Documentation):** Complete `README.md`, architecture, installation, development, learning notes, and ADRs.

## Non-Functional Requirements
- **NFR-01 (Security):** Zero hardcoded secrets; `.env` excluded via `.gitignore` and `.dockerignore`.
- **NFR-02 (Maintainability):** Clean module boundaries, Conventional Commits, and GitHub Flow branching.
