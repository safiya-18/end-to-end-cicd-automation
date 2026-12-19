# System Architecture

## Overview (Beginner-Friendly)
Think of a **CI/CD pipeline** as an automated assembly line for software:
1. **GitHub** is where your source code lives. Every time you push a change or open a Pull Request (PR), GitHub records it.
2. **Jenkins** is the factory manager. Running inside a Docker container, it watches GitHub and runs the steps defined in our `Jenkinsfile`.
3. **Node.js & Automated Tests** verify that the code works and follows style rules before anything is packaged.
4. **Docker** packages the tested Node.js app into a portable container image so it runs the exact same way everywhere.
5. **Automated Deployment** starts the new container and checks `/health` to confirm the app is alive.

## Pipeline Flow

```mermaid
flowchart LR
    Dev["Developer (Git Push / PR)"] --> GH["GitHub Repository"]
    GH -->|"Webhook / Poll"| Jen["Jenkins Controller (Docker)"]
    Jen -->|"Stage 1-3"| CI["Install, Lint & Test (Node.js)"]
    CI -->|"Stage 4"| Build["Docker Build & Tag"]
    Build -->|"Stage 5"| Deploy["Deploy Container"]
    Deploy -->|"Stage 6"| Verify["Health Check (/health)"]
```

## Implemented & Planned Components
- `src/config/env.js` — Validates `PORT` and reads environment variables (`Phase 2`)
- `src/middleware/errorHandler.js` — Centralized JSON response, `404`, `405`, and `500` error handling (`Phase 2`)
- `src/routes/health.js` & `src/routes/info.js` — `GET /health` and `GET /api/info` handlers (`Phase 2`)
- `src/app.js` & `src/server.js` — `createApp()` HTTP router factory and graceful-shutdown entrypoint (`Phase 2`)
- `tests/` — Unit (`node:test`) and live HTTP integration test suites (`Phase 2`)
- `Dockerfile` & `docker-compose.yml` — Container packaging (`Phase 3`)
- `jenkins/` & `Jenkinsfile` — Jenkins-in-Docker & Pipeline-as-Code (`Phases 4–5`)
