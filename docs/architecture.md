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
    Build -->|"Stage 5 (Planned: Phase 5)"| Deploy["Deploy Container (Phase 5)"]
    Deploy -->|"Stage 6 (Planned: Phase 5)"| Verify["Health Check (/health) (Phase 5)"]
```

## Implemented & Planned Components
- `src/config/env.js` — Validates `PORT` and reads environment variables (`Phase 2`)
- `src/middleware/errorHandler.js` — Centralized JSON response, `404`, `405`, and `500` error handling (`Phase 2`)
- `src/routes/health.js` & `src/routes/info.js` — `GET /health` and `GET /api/info` handlers (`Phase 2`)
- `src/app.js` & `src/server.js` — `createApp()` HTTP router factory and graceful-shutdown entrypoint (`Phase 2`)
- `tests/` — Unit (`node:test`) and live HTTP integration test suites (`Phase 2`)
- `Dockerfile`, `.dockerignore`, & `docker-compose.yml` — Single-stage `node:24-alpine` production container (`Phase 3`)
- `jenkins/Dockerfile`, `jenkins/docker-compose.yml`, `jenkins/README.md` — Jenkins-in-Docker CI controller (`Phase 4`)
- `Jenkinsfile` — Declarative CI pipeline (`Phase 4`; automated CD deployment planned for `Phase 5`)

## Container Architecture (Phase 3)
- **Base Image:** `node:24-alpine` (lightweight Linux image matching local Node 24).
- **Build Context (`.dockerignore`):** Excludes `.git/`, `node_modules/`, `.env*`, `docs/`, `tests/`, and `.planning/` so only `package*.json` and `src/` enter the image.
- **Port Mapping:** `${HOST_PORT:-3000}:3000` maps the configurable host port to the fixed internal container port `3000`.
- **Non-Root Execution:** Runs as the built-in `node` user (`uid=1000`) rather than `root`.
- **Health Check:** Uses Node's built-in `fetch()` against `http://127.0.0.1:3000/health` every 30s (`HEALTHCHECK`), avoiding extra OS packages like `curl`.

## CI Pipeline Architecture (Phase 4)
- **Jenkins Controller:** Runs `jenkins/jenkins:lts` with Node.js 24 (`v24.24.0`), npm (`11.21.3`), and `docker-ce-cli` (`29.10.2`), capped at `JAVA_OPTS="-Xms256m -Xmx768m"` and `1` build executor (`Jenkins.get().setNumExecutors(1)`).
- **Persistence & Ports:** Stores jobs, plugins, and credentials in the `jenkins_home` named volume and exposes `${JENKINS_PORT:-8080}:8080`.
- **Docker-outside-of-Docker:** Mounts `/var/run/docker.sock` using `group_add: ["${DOCKER_GID:-0}"]` (never `chmod 777`) so Jenkins can run `docker build` against the host Docker daemon. *(Local learning only — grants broad host Docker access.)*
- **Pipeline Stages (`Jenkinsfile`):** `Checkout` → `Environment Information` → `Install Dependencies (npm ci)` → `Lint (npm run lint)` → `Automated Tests (npm test)` → `Docker Build Verification (cicd-automation-api:ci-${BUILD_NUMBER})` → `post` reporting & temporary image cleanup (`docker rmi -f`).
- **Verified CI Baseline (Build #1):** `SUCCESS` on `feat/jenkins-ci` (`1afd56d`) — Lint passed, 13/13 tests passed, Docker build passed, temporary CI image cleaned up. Automated CD deployment is deferred to Phase 5.
