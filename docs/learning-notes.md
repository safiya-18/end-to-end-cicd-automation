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

## Phase 3: Docker Containerization
- **Images vs. Containers:**
  An **image** (`Dockerfile` -> `docker build`) is a read-only blueprint of your app and runtime. A **container** (`docker compose up`) is a live running instance of that blueprint.
- **Image Layers & Caching:**
  Each instruction in a `Dockerfile` (`FROM`, `COPY`, `RUN`) creates a cached layer. By copying `package.json` and `package-lock.json` and running `npm ci --omit=dev` *before* `COPY src ./src`, Docker reuses the dependency layer whenever only your code changes.
- **Why `.dockerignore`?**
  Just like `.gitignore` protects GitHub, `.dockerignore` stops `.git/`, `node_modules/`, `.env*`, and `docs/` from being sent to Docker during `docker build`—keeping images small and preventing secrets from leaking into image layers.
- **Why Run as Non-Root (`USER node`)?**
  By default, processes inside a container run as `root`. Switching to `USER node` (`uid=1000`) follows the principle of least privilege: if the app were ever compromised, the attacker does not have root access inside the container.
- **Why Separate `HOST_PORT` from Container `PORT`?**
  Keeping `PORT=3000` fixed inside the container ensures `EXPOSE 3000` and `HEALTHCHECK` always work, while `${HOST_PORT:-3000}:3000` in `docker-compose.yml` lets you change the port on your laptop without touching the container config.
- **How `HEALTHCHECK` Works Without `curl`:**
  Alpine Linux is minimal and does not include `curl`. Using `node -e "fetch('http://127.0.0.1:3000/health')..."` leverages Node's built-in HTTP client so Docker knows when the API is genuinely ready (`healthy`).

## Phase 4: Jenkins & GitHub CI Integration
- **Why Run Jenkins in Docker with a Named Volume (`jenkins_home`)?**
  Running Jenkins in a container keeps Windows clean, while the `jenkins_home` volume ensures your installed plugins, jobs, and credentials survive `docker compose down`.
- **Why Cap JVM Memory (`-Xmx768m`) and Executors (`1`)?**
  Java can otherwise claim too much RAM inside a ~2.76 GiB Docker Desktop VM. Limiting Jenkins to `1` executor prevents parallel builds from running `npm ci` and `docker build` at the same time.
- **How Docker-outside-of-Docker (`/var/run/docker.sock`) Works & Its Risk:**
  Mounting `/var/run/docker.sock` lets `docker build` inside Jenkins talk to the host Docker Desktop daemon instead of running a second Docker daemon inside Jenkins. Using `group_add` avoids unsafe `chmod 777`, but remember: socket access gives Jenkins broad host-Docker privileges (for local learning only).
- **Why `Jenkinsfile` (Pipeline-as-Code) + `post { cleanup }`?**
  Storing the pipeline stages in `Jenkinsfile` versions CI alongside your code. Removing `cicd-automation-api:ci-${BUILD_NUMBER}` in `post { cleanup }` with `|| true` keeps disk usage low without hiding an earlier test or lint failure.
- **Observed Build #1 Notes:**
  Build #1 succeeded on `feat/jenkins-ci` (`1afd56d`: lint passed, 13/13 tests passed, Docker build passed, CI image cleaned up). Remaining non-blocking warnings to note: Jenkins Git tool configuration notice and Docker's legacy builder deprecation notice (BuildKit is recommended for future builds).

## Phase 5: Automated Deployment & Verification
- **Deploy the Exact Tested Artifact (`--no-build`):**
  Jenkins runs `npm run lint` and `npm test` against the checked-out source first, then builds `cicd-automation-api:ci-${BUILD_NUMBER}` from that verified source, tags it as `:latest`, and deploys it with `docker compose -p cicd-app up -d --no-build`. This guarantees the running container is built from the exact code that passed CI without rebuilding during deploy.
- **Why `:latest` and `:previous` Image Tagging?**
  Before overwriting `:latest`, Jenkins tags the old `:latest` as `:previous`. If the new container fails health checks, Jenkins immediately restores `:previous` -> `:latest` and re-runs Compose without needing an external registry.
- **Why `DEPLOY_ATTEMPTED` Cannot Live in Declarative `environment {}`:**
  Jenkins Declarative Pipeline re-applies the top-level `environment { ... }` block when entering `post { ... }`, which would reset a flag back to `'false'`. Leaving `DEPLOY_ATTEMPTED` unset until right before `docker compose up` ensures `post { failure }` reliably knows whether deployment actually started.
- **Why `host.docker.internal` in Smoke Tests?**
  Inside the Jenkins container, `localhost` refers to Jenkins itself. On Docker Desktop, `host.docker.internal:3000` routes to the Windows host's published port, testing both the app and the host port mapping end-to-end.
