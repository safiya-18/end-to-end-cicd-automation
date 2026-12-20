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
    GH -->|"Trigger / SCM"| Jen["Jenkins Controller (Docker)"]
    Jen -->|"Stages 1-5"| CI["Install, Lint & Test (Node.js)"]
    CI -->|"Stage 6"| Build["Docker Build (ci-BUILD_NUMBER)"]
    Build -->|"Stage 7 (Phase 5)"| Deploy["Tag :latest & Compose Deploy (cicd-app)"]
    Deploy -->|"Stage 8 (Phase 5)"| Verify["Health Poll + /health & /api/info"]
    Verify -.->|"On Failure (DEPLOY_ATTEMPTED=true)"| Rollback["Restore :previous & Re-Verify"]
```

## Implemented & Planned Components
- `src/config/env.js` — Validates `PORT` and reads environment variables (`Phase 2`)
- `src/middleware/errorHandler.js` — Centralized JSON response, `404`, `405`, and `500` error handling (`Phase 2`)
- `src/routes/health.js` & `src/routes/info.js` — `GET /health` and `GET /api/info` handlers (`Phase 2`)
- `src/app.js` & `src/server.js` — `createApp()` HTTP router factory and graceful-shutdown entrypoint (`Phase 2`)
- `tests/` — Unit (`node:test`) and live HTTP integration test suites (`Phase 2`)
- `Dockerfile`, `.dockerignore`, & `docker-compose.yml` — Single-stage `node:24-alpine` application container (`Phase 3` & `image: cicd-automation-api:latest` in `Phase 5`)
- `jenkins/Dockerfile`, `jenkins/docker-compose.yml`, `jenkins/README.md` — Jenkins-in-Docker CI/CD controller with `docker-compose-plugin` (`Phases 4–5`)
- `Jenkinsfile` — Declarative CI/CD pipeline with automated deploy, smoke verification, and rollback (`Phases 4–5`)

## Container Architecture (Phase 3)
- **Base Image:** `node:24-alpine` (lightweight Linux image matching local Node 24).
- **Build Context (`.dockerignore`):** Excludes `.git/`, `node_modules/`, `.env*`, `docs/`, `tests/`, and `.planning/` so only `package*.json` and `src/` enter the image.
- **Port Mapping:** `${HOST_PORT:-3000}:3000` maps the configurable host port to the fixed internal container port `3000`.
- **Non-Root Execution:** Runs as the built-in `node` user (`uid=1000`) rather than `root`.
- **Health Check:** Uses Node's built-in `fetch()` against `http://127.0.0.1:3000/health` every 30s (`HEALTHCHECK`), avoiding extra OS packages like `curl`.

## CI/CD Pipeline Architecture (Phases 4–5)
- **Jenkins Controller:** Runs `jenkins/jenkins:lts` with Node.js 24, npm, `docker-ce-cli`, and `docker-compose-plugin`, capped at `JAVA_OPTS="-Xms256m -Xmx768m"` and `1` build executor (`Jenkins.get().setNumExecutors(1)`).
- **Persistence & Ports:** Stores jobs, plugins, and credentials in the `jenkins_home` named volume and exposes `${JENKINS_PORT:-8080}:8080`.
- **Docker-outside-of-Docker:** Mounts `/var/run/docker.sock` using `group_add: ["${DOCKER_GID:-0}"]` (never `chmod 777`) so Jenkins can run `docker build` and `docker compose` against the host Docker daemon. *(Local learning only — grants broad host Docker access.)*
- **Pipeline Stages (`Jenkinsfile`):**
  1. **Checkout:** Checks out source via `checkout scm` and prints branch + latest commit.
  2. **Environment Information:** Prints `node`, `npm`, `docker`, `docker compose`, build number, and commit hash.
  3. **Install Dependencies:** Runs `npm ci`.
  4. **Lint:** Runs `npm run lint` (`eslint .`).
  5. **Automated Tests:** Runs `npm test` (13 unit & integration tests).
  6. **Docker Build Verification:** Builds `cicd-automation-api:ci-${BUILD_NUMBER}`.
  7. **Deploy (Local Docker Desktop):** Backs up existing `cicd-automation-api:latest` as `:previous`, tags `ci-${BUILD_NUMBER}` as `:latest`, sets `DEPLOY_ATTEMPTED=true` immediately before deployment, and runs `docker compose -p cicd-app up -d --no-build --remove-orphans` on the local Docker Desktop host (this is a local Docker deployment, not a cloud/remote production deployment).
  8. **Post-Deploy Verification:** Polls `docker inspect` health status on `cicd-app-api-1` for up to 45s (15 × 3s), then verifies `HTTP 200` on `GET /health` and `GET /api/info` via `http://host.docker.internal:${HOST_PORT}`.
- **Rollback & Cleanup (`post`):**
  - If an early CI stage fails (`DEPLOY_ATTEMPTED` unset), the running container is left untouched.
  - If `Deploy` or `Post-Deploy Verification` fails (`DEPLOY_ATTEMPTED=true`): restores `:previous` → `:latest`, redeploys `--no-build`, and re-runs health + endpoint verification (preserving `FAILURE` build status). If no `:previous` image exists, tears down the failed deployment via `docker compose -p cicd-app down --remove-orphans`.
  - `post { cleanup }` removes the temporary `cicd-automation-api:ci-${BUILD_NUMBER}` tag without masking pipeline errors.
- **Verified CI/CD Baseline:** Rollback verified in **Build #5** (`FAILURE` preserved, `:previous` restored, container `(healthy)`), and clean end-to-end CI/CD verified in **Build #6** (`SUCCESS` on `feat/automated-deployment` @ `e38033e`).
