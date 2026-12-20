# Phase 4 Plan: Jenkins & GitHub CI Integration

- **Target Branch:** `feat/jenkins-ci` (created from `main` at `1af4fae`)
- **Goal:** Stand up a local Jenkins controller in Docker, integrate it with GitHub, and implement a declarative `Jenkinsfile` that runs automated CI stages (`Checkout -> Node.js Setup -> Install -> Lint -> Test -> Docker Build Verification -> Reporting`).
- **Scope Boundary:** Automated deployment (CD) and post-deploy smoke verification belong to **Phase 5** and are excluded here.

---

## 1. Machine Resource Constraints (Observed)
- **Docker Desktop:** `12 CPUs`, `~2.76 GiB RAM` (`2,968,272,896 bytes`).
- **Impact:** Default JVM memory settings can over-allocate RAM inside a 2.76 GiB Docker VM. We will cap Jenkins JVM heap via `JAVA_OPTS="-Xms256m -Xmx768m"` and keep `jenkins/docker-compose.yml` lean (single controller, no separate agent containers).

---

## 2. Jenkins-in-Docker Architecture

```text
GitHub (safiya-18/end-to-end-cicd-automation)
  │  (Manual trigger / Poll SCM / Optional smee.io webhook relay)
  ▼
Jenkins Controller Container (jenkins/docker-compose.yml)
  ├── Image: jenkins/Dockerfile (FROM jenkins/jenkins:lts + Node.js 24 + docker-ce-cli)
  ├── Port: ${JENKINS_PORT:-8080}:8080 (Web UI)
  ├── Volume: jenkins_home:/var/jenkins_home (persists jobs, plugins, credentials)
  ├── Socket: /var/run/docker.sock (Docker-outside-of-Docker for `docker build`)
  └── JVM Cap: JAVA_OPTS="-Xms256m -Xmx768m"
```

### Key Architectural Decisions
1. **Separate `jenkins/docker-compose.yml`:** Keeps Jenkins infrastructure isolated from the root `docker-compose.yml` (the app itself).
2. **Custom `jenkins/Dockerfile` (`jenkins/jenkins:lts` + Node 24 + `docker-ce-cli`):** The stock Jenkins image lacks Node.js and the Docker CLI. Installing them once in `jenkins/Dockerfile` avoids brittle runtime tool-installer plugins.
3. **Docker-outside-of-Docker (`/var/run/docker.sock`):** Reuses the host Docker Desktop daemon for `docker build` verification instead of running a heavy nested Docker daemon (DinD).
   - **Safe Socket Permissions:** Never use `chmod 777` on `/var/run/docker.sock`. Use `group_add: ["${DOCKER_GID:-0}"]` in `jenkins/docker-compose.yml` (defaulting to `0` on Docker Desktop WSL2, overridable via `DOCKER_GID` on Linux).
   - **Security Note:** Mounting `/var/run/docker.sock` grants the Jenkins container broad (root-equivalent) access to the host Docker daemon. **This setup is for local learning only**; in production, use isolated build agents or rootless DinD.
4. **One-Executor Configuration:** Configure Jenkins with `1` build executor (`setNumExecutors(1)`) so concurrent builds cannot exhaust the ~2.76 GiB Docker VM.
5. **GitHub Trigger Strategy:**
   - Primary (zero external dependencies): Manual *Build Now* or *Poll SCM* (`H/5 * * * *`).
   - Optional (event-driven): Webhook relay (`smee.io` or `ngrok`) forwarding GitHub `push` events to `http://localhost:8080/github-webhook/`.
5. **Required Jenkins Plugins:** `git`, `workflow-aggregator` (Pipeline), `github`, `credentials-binding`, `timestamper` (standard suggested plugins cover most of these).
6. **Credentials Security:** Never store GitHub PATs or passwords in `Jenkinsfile` or Compose files. Store any tokens in **Jenkins Credentials Manager** (Secret Text / Username with Password).

---

## 3. Declarative CI Pipeline (`Jenkinsfile`)
1. **Checkout:** `checkout scm`
2. **Environment Info:** Print `node -v`, `npm -v`, `docker --version`
3. **Install Dependencies:** `npm ci` (installs devDependencies needed for ESLint)
4. **Lint:** `npm run lint`
5. **Test:** `npm test` (runs all 13 unit + integration tests via `node:test`)
6. **Docker Build Verification:** `docker build -t cicd-automation-api:ci-${BUILD_NUMBER} .`
7. **Post / Reporting:** Log clear `SUCCESS` / `FAILURE` status and remove the temporary `ci-${BUILD_NUMBER}` image (`docker rmi`) in `post { always { ... } }` to conserve disk space.

---

## 4. Task Breakdown & Dependencies

1. [x] **Task 1 — Branch & Jenkins Container Setup:**
   - Create `feat/jenkins-ci` from `main`.
   - Create `jenkins/Dockerfile`, `jenkins/docker-compose.yml`, and `jenkins/README.md` (with `jenkins_home` volume, `1` executor, safe `group_add`, and `JAVA_OPTS` memory cap).
   - Verify `docker compose -f jenkins/docker-compose.yml config`.
2. [x] **Task 2 — Start Jenkins & Complete Initial Setup *(depends on Task 1)*:**
   - Start Jenkins (`docker compose -f jenkins/docker-compose.yml up -d --build`), unlock with initial admin password, install suggested plugins + GitHub plugin, and verify `node -v` (`v24.24.0`), `npm -v` (`11.21.3`), `docker --version` (`29.10.2`), and `docker info` inside the container.
3. [x] **Task 3 — Create Declarative `Jenkinsfile` *(depends on Task 1)*:**
   - Add `Jenkinsfile` at repository root with all 6 CI stages + `post` cleanup/reporting.
4. [x] **Task 4 — Configure GitHub Pipeline Job & Verify CI Run *(depends on Tasks 2 & 3)*:**
   - Created Pipeline job `end-to-end-cicd-automation` pointing to `https://github.com/safiya-18/end-to-end-cicd-automation.git` (`*/feat/jenkins-ci`).
   - Verified Build #1 `SUCCESS` on commit `1afd56d` (all 6 stages passed, 13/13 tests passed, lint passed, Docker build passed, temporary CI image removed).
   - *Remaining non-blocking warnings:* Jenkins Git tool configuration notice and Docker legacy builder deprecation notice.
5. [x] **Task 5 — Documentation & GSD Updates *(depends on Task 4)*:**
   - Updated `README.md`, `docs/architecture.md`, `docs/installation.md`, `docs/development.md`, `docs/learning-notes.md`, `.planning/STATE.md`, `.planning/ROADMAP.md`, and `04-PLAN.md`.

---

## 5. Risks & Troubleshooting Scenarios
- **Docker socket permission denied inside Jenkins:** On Linux/WSL2 Docker Desktop, `/var/run/docker.sock` may be owned by a different GID than the `jenkins` user. *Mitigation:* Document checking socket GID / adding `group_add` or adjusting permissions if `docker build` fails with `permission denied`.
- **Memory pressure (~2.76 GiB Docker VM):** Jenkins + `npm ci` + `docker build` running concurrently. *Mitigation:* Cap JVM heap (`-Xmx768m`), stop the Phase 3 `api` container before running Jenkins CI, and clean up `ci-${BUILD_NUMBER}` images in `post { always }`.
- **Webhook unreachable on `localhost:8080`:** GitHub cannot POST directly to `localhost`. *Mitigation:* Use *Build Now* / *Poll SCM* as baseline, with `smee.io` documented as an optional webhook relay.

---

## 6. Acceptance Criteria
1. Jenkins controller runs cleanly via `jenkins/docker-compose.yml` with persistent `jenkins_home` volume and bounded JVM memory.
2. `Jenkinsfile` executes Checkout, Node/Docker check, `npm ci`, `npm run lint`, `npm test` (13/13), and `docker build` verification cleanly.
3. Temporary CI Docker images are cleaned up after each build.
4. Zero secrets or tokens committed to Git.
5. All docs and GSD `.planning/` files updated accurately.

---

## 7. Proposed Commit Strategy
1. `ci(jenkins): add Jenkins-in-Docker setup and setup guide` (`jenkins/Dockerfile`, `jenkins/docker-compose.yml`, `jenkins/README.md`)
2. `ci(pipeline): add declarative Jenkinsfile for CI verification` (`Jenkinsfile`)
3. `docs(ci): update project docs, learning notes, and GSD Phase 4 state` (`README.md`, `docs/`, `.planning/`)
