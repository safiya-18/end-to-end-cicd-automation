# Phase 5 Plan: Automated Deployment & Verification

- **Current Branch:** `main` (`08fe8dc`, synced with `origin/main`)
- **Target Branch:** `feat/automated-deployment` *(not yet created — will be branched from `main` after plan approval)*
- **Goal:** Extend the declarative `Jenkinsfile` from CI-only to full **CI/CD**—automatically deploying the verified Docker image via Docker Compose, running post-deployment health & endpoint smoke checks, and rolling back cleanly if deployment verification fails.
- **Scope Boundary:** Preserve Phase 1–4 behavior (`src/`, `tests/`, `Dockerfile`, and existing CI stages remain intact). No Kubernetes, cloud registries, or unnecessary infrastructure.

---

## 1. Deployment & Verification Architecture

```text
Jenkins CI Stages (Phase 4)
  Checkout -> Env Info -> npm ci -> npm run lint -> npm test (13/13) -> docker build (ci-${BUILD_NUMBER})
       │
       ▼ (CI Passed)
Phase 5 CD Stages
  1. Prepare Release & Backup Previous
     - If cicd-automation-api:latest exists -> tag as cicd-automation-api:previous
     - Tag cicd-automation-api:ci-${BUILD_NUMBER} as cicd-automation-api:latest
  2. Deploy Container (Docker Compose)
     - Run: docker compose -p cicd-app up -d --no-build --remove-orphans
  3. Post-Deploy Verification (Smoke Tests)
     - Poll container health until "healthy" (max ~45s)
     - Verify HTTP 200 on GET /health and GET /api/info via host.docker.internal:${HOST_PORT:-3000}
  4. Rollback on Failure (only if Deploy/Verification was attempted)
     - If CI fails early (Lint/Tests), keep the existing running container untouched
     - If Deploy or Verification fails:
       - If cicd-automation-api:previous exists -> restore :latest, re-run `up -d --no-build`, and re-verify `/health`
       - Otherwise -> `docker compose -p cicd-app down --remove-orphans` (leave no broken container running)
```

### Deployment Safety Controls
1. **CI Gate Before Deploy:** `Deploy` only runs after `npm ci`, `npm run lint`, `npm test` (13/13), and `docker build` succeed.
2. **Scoped Rollback Guard:** A pipeline flag (`DEPLOY_ATTEMPTED = true` set only when `Deploy` starts) ensures early CI failures never disrupt or roll back a healthy running container.
3. **Exact Tested Artifact (`--no-build`):** Jenkins tags the exact `ci-${BUILD_NUMBER}` image as `latest` and deploys with `--no-build`, preventing drift between tested and deployed code.
4. **Deterministic Container Lifecycle (`-p cicd-app --remove-orphans`):** Replaces the same container cleanly without leaving stale containers or port conflicts.
5. **Failure Transparency:** Rollback restores service availability while keeping the Jenkins build status as `FAILURE`, and `post { cleanup }` removes temporary `ci-${BUILD_NUMBER}` tags without masking errors.
6. **Least Privilege & Zero Secrets:** The deployed container runs as non-root `USER node` (`uid=1000`) in `NODE_ENV=production` with no secrets in `Jenkinsfile` or Compose.

### Beginner-Friendly Architectural Decisions
1. **Why add `image: cicd-automation-api:latest` to `docker-compose.yml`?**
   Currently `docker-compose.yml` only has `build: .`. Adding `image: cicd-automation-api:latest` lets local users still run `docker compose up -d --build`, while Jenkins can tag the exact CI-tested image (`ci-${BUILD_NUMBER}`) as `latest` and deploy it with `--no-build` (deploying the exact artifact that passed tests).
2. **Why use a fixed Compose project name (`-p cicd-app`)?**
   By default, Docker Compose names containers after the folder name. Using `-p cicd-app` ensures Jenkins always updates the same `cicd-app-api-1` container cleanly instead of leaving duplicate containers behind.
3. **Why check `host.docker.internal:3000` instead of `localhost:3000`?**
   Inside the Jenkins container, `localhost` is Jenkins itself. On Docker Desktop, `host.docker.internal` routes to the Windows host's published port `3000`, verifying both the container *and* the host port mapping end-to-end without adding custom Docker networks.
4. **Why keep `previous` image tagging for rollback?**
   Tagging the last working image as `:previous` before deploying gives instant local rollback without needing an external Docker registry.
5. **Check `docker compose` CLI availability in Jenkins:**
   Verify `docker compose version` inside `jenkins-jenkins-1`; if `docker-compose-plugin` is not yet installed in `jenkins/Dockerfile`, add it alongside `docker-ce-cli`.

---

## 2. Task Breakdown & Dependencies

1. **Task 1 — Branch & Compose Prerequisite Check:**
   - Create `feat/automated-deployment` from `main`.
   - Verify `docker compose version` inside `jenkins-jenkins-1` (add `docker-compose-plugin` to `jenkins/Dockerfile` only if missing).
   - Add `image: cicd-automation-api:latest` to `docker-compose.yml` and validate with `docker compose config`.
2. **Task 2 — Extend `Jenkinsfile` with CD, Smoke Verification & Rollback *(depends on Task 1)*:**
   - Add `Deploy` stage (backup `:previous`, tag `:latest`, `docker compose -p cicd-app up -d --no-build --remove-orphans`).
   - Add `Post-Deploy Verification` stage (wait for Docker `healthy` status + verify `GET /health` and `GET /api/info` return `200 OK`).
   - Implement rollback logic on deploy/verify failure and clean up temporary `ci-${BUILD_NUMBER}` tag in `post { cleanup }`.
3. **Task 3 — End-to-End CI/CD & Rollback Verification *(depends on Task 2)*:**
   - Push `feat/automated-deployment` (with approval) and trigger Jenkins build #1 (happy path) so `cicd-automation-api:latest` is live and healthy.
   - Verify all CI + CD stages pass, container is `(healthy)`, and `/health` + `/api/info` return `200 OK` on `http://localhost:3000`.
   - **Rollback Verification Test:** Safely simulate a post-deploy verification failure (without breaking `main`), trigger a Jenkins build, and confirm:
     1. Rollback triggers and restores `cicd-automation-api:previous` as `:latest`.
     2. `cicd-app-api-1` restarts and passes post-rollback `/health` verification (`healthy` + `200 OK`).
     3. The Jenkins build itself is still marked `FAILURE` (rollback does not mask the failure).
     4. Revert the temporary failure simulation and re-run a clean passing build.
4. **Task 4 — Documentation & GSD Updates *(depends on Task 3)*:**
   - Update `README.md`, `docs/architecture.md`, `docs/development.md`, `docs/installation.md`, `docs/learning-notes.md`, `.planning/STATE.md`, and `.planning/ROADMAP.md`.

---

## 3. Risks & Mitigations
- **Port `3000` already occupied on host:** If a manual `npm start` or old Compose container is running on port `3000`, Jenkins deploy will fail with port-in-use. *Mitigation:* Stop manual containers before CI/CD runs; fixed `-p cicd-app` replaces previous CI-deployed containers cleanly.
- **`docker compose` plugin missing in Jenkins container:** *Mitigation:* Check `docker compose version` in Task 1 and install `docker-compose-plugin` if needed.
- **Health check timing race:** Container may take 5–30s to transition from `starting` to `healthy`. *Mitigation:* Poll `docker inspect` health status in a bounded retry loop (e.g., up to 15 attempts x 3s = 45s) before failing.

---

## 4. Acceptance Criteria
1. Jenkins pipeline runs CI (`npm ci`, `lint`, `13/13 tests`, `docker build`) and automatically deploys `cicd-app` via Docker Compose.
2. Post-deploy verification confirms `(healthy)` status and `HTTP 200` on `/health` and `/api/info`.
3. Failed deploy/verification triggers automatic rollback to `:previous` (or clean `down` if none).
4. Zero secrets in Git; `npm run lint` and `npm test` pass; docs and `.planning/` updated.
