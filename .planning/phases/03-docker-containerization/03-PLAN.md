# Phase 3 Plan: Docker Containerization

- **Target Branch:** `feat/docker-containerization` (created from `main` at `30ad729`)
- **Goal:** Package the existing zero-dependency Node.js HTTP API into a secure, lightweight, reproducible Docker container with a clean production `Dockerfile`, `.dockerignore`, `docker-compose.yml`, non-root execution, and automated container `HEALTHCHECK`.
- **Scope Boundary:** Jenkins integration belongs to Phase 4 and is excluded here. No application code changes are required unless a container-specific bug is discovered.

---

## Architecture & Infrastructure Evaluation

```text
Host (Windows / PowerShell)
  └── Docker Compose (default project bridge network)
        └── Service: api (single-stage production Dockerfile, node:24-alpine)
              ├── User: node (uid=1000, non-root)
              ├── Port mapping: ${HOST_PORT:-3000}:3000 (host:container)
              ├── Env: NODE_ENV=production, PORT=3000 (fixed inside container)
              └── HEALTHCHECK: Node fetch() -> http://127.0.0.1:3000/health
```

- **Base Image (`node:24-alpine`):** Matches local Node.js `v24.22.3`, keeps image size small, and includes a built-in non-root `node` user.
- **Dockerfile Architecture Decision (Single-Stage vs. Multi-Stage):**
  - *Multi-stage build:* Adds a `builder` stage to compile assets (TypeScript, native addons) and discard `devDependencies` before copying artifacts to a slim `runner` stage.
  - *Single-stage production `Dockerfile` (Chosen):* Our API is pure ES modules with **zero runtime dependencies** and **no build/transpile step**. A multi-stage build here would copy the exact same files between two identical `node:24-alpine` stages with zero size or security benefit. Following **Ponytail (YAGNI)**, a single-stage `Dockerfile` running `npm ci --omit=dev` (to validate `package-lock.json` without installing ESLint) and `USER node` is the cleanest, least complex production-appropriate choice. *(Upgrade trigger: switch to multi-stage if TypeScript or a frontend build step is added later.)*
- **Port Separation (`HOST_PORT` vs. Container `PORT`):**
  - Inside the container, the app **always** listens on `PORT=3000` (matching `EXPOSE 3000` and `HEALTHCHECK`).
  - On the host, `docker-compose.yml` maps `${HOST_PORT:-3000}:3000`. Changing the host port (e.g., `HOST_PORT=8080`) avoids local port collisions without affecting container internals or healthchecks.
- **Persistent Volumes?** **Not needed.** The API is stateless (no database or file uploads). Adding volumes now would be unnecessary infrastructure.
- **Custom Docker Networks?** **Not needed.** Docker Compose automatically creates an isolated default bridge network per project.

---

## Task Breakdown & Dependencies

### Task 1: Create Branch & `.dockerignore`
- **What:** Create branch `feat/docker-containerization` from `main` and add `.dockerignore`.
- **Why:** Prevents `node_modules/`, `.git/`, `.env`, `.planning/`, `docs/`, and `tests/` from entering the Docker build context (faster builds, smaller images, no leaked `.env`).
- **How:** Exclude `.git`, `.gitignore`, `node_modules`, `.env*`, `npm-debug.log*`, `.planning`, `docs`, `tests`, `coverage`, `*.md`.
- **Verification:** `git status` shows clean branch; `.dockerignore` covers all non-runtime files.

### Task 2: Create Production `Dockerfile` (Depends on Task 1)
- **What:** Single-stage production `Dockerfile` using `node:24-alpine`, `npm ci --omit=dev`, non-root `USER node`, `EXPOSE 3000`, `HEALTHCHECK`, and `CMD ["node", "src/server.js"]`.
- **Why:** Produces a minimal, secure, reproducible container image without multi-stage boilerplate, exits cleanly on `SIGTERM` (handled by `src/server.js`), and reports health natively without installing `curl`.
- **How:** Copy `package*.json` first for layer caching, run `npm ci --omit=dev`, copy `src/`, set `NODE_ENV=production` and `PORT=3000`, switch to `USER node`, and use Node's built-in `fetch()` in `HEALTHCHECK CMD node -e "..."`.
- **Commands:** `docker build -t cicd-automation-api:local .`
- **Expected Result:** Build completes cleanly with cached layers; `docker images cicd-automation-api:local` shows the image.
- **Common Errors:**
  - *Line-ending or permission issues:* `USER node` cannot write to `/app` if files are owned by `root`—not an issue here since the app only reads `src/`, and we can set `--chown=node:node` on `COPY` if needed.
  - *`HEALTHCHECK` fails on Alpine:* Using `curl` fails if `curl` isn't installed; using `node -e "fetch(...)"` avoids this completely.

### Task 3: Create `docker-compose.yml` (Depends on Task 2)
- **What:** Define a single `api` service building `.` with port mapping `${HOST_PORT:-3000}:3000`, fixed container `PORT=3000` & `NODE_ENV=production`, and `restart: unless-stopped`.
- **Why:** Gives developers a single reproducible command (`docker compose up -d --build`) and separates `HOST_PORT` (host side) from `PORT=3000` (container side) so host port changes never break container healthchecks.
- **How to change host port:** Set `HOST_PORT=8080` in `.env` or inline (`$env:HOST_PORT="8080"; docker compose up -d`) while the container still listens on `3000`.
- **Commands:**
  - `docker compose up -d --build`
  - `docker compose ps` (verify `healthy` status)
  - `docker compose logs -f api`
  - `docker compose down`
- **Expected Result:** Container starts, reaches `healthy` status, and `http://localhost:${HOST_PORT:-3000}/health` + `/api/info` return `200 OK` with `environment: "production"`.
- **Common Errors:**
  - *Port 3000 already in use:* Stop local `npm start` or run with `HOST_PORT=3001`.
  - *Missing `.env` file:* Avoided by using `${HOST_PORT:-3000}` default syntax instead of a strict `env_file`.

### Task 4: Container Security & Lifecycle Verification (Depends on Task 3)
- **What:** Verify non-root execution, environment config, graceful shutdown (`SIGTERM`), and zero secrets inside the image.
- **Commands:**
  - `docker exec <container> id` (confirm `uid=1000(node)`)
  - `docker inspect --format='{{.State.Health.Status}}' <container>` (confirm `healthy`)
  - `curl.exe http://localhost:3000/health` and `curl.exe http://localhost:3000/api/info`
  - `docker compose down` (confirm clean exit)
  - `npm run lint` and `npm test` (confirm no regressions)

### Task 5: Documentation & GSD Updates (Depends on Task 4)
- **What:** Update `README.md`, `docs/installation.md`, `docs/architecture.md`, `docs/development.md`, `docs/learning-notes.md`, `.planning/STATE.md`, and `.planning/ROADMAP.md`.
- **Why:** Document Docker commands, troubleshooting, and beginner-friendly concepts (images vs containers, layer caching, `.dockerignore`, non-root users, healthchecks).

---

## Git Commit Strategy
- Work exclusively on `feat/docker-containerization`.
- Logical commits using Conventional Commits:
  1. `build(docker): add Dockerfile, .dockerignore, and docker-compose.yml`
  2. `docs(docker): update guides, learning notes, and GSD Phase 3 state`
- Do not merge into `main` until verified and approved.

---

## Acceptance Criteria
1. `docker build` succeeds cleanly using `node:24-alpine` and `.dockerignore`.
2. Container runs as non-root `node` user (`uid=1000`).
3. `docker compose up -d` starts the API, and `docker compose ps` reports `(healthy)`.
4. `GET /health` and `GET /api/info` respond with `200 OK` on `localhost:3000`.
5. `npm run lint` and `npm test` continue to pass (13/13).
6. All 5 documentation files + GSD tracking are updated and accurate.
