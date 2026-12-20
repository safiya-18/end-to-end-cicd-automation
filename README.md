# End-to-End CI/CD Automation Platform

An industry-oriented learning project that builds a working **CI/CD pipeline** using **Node.js**, **GitHub**, **Jenkins**, and **Docker**, with automated testing and deployment.

## Architecture Overview

```text
Developer (Git) ---> GitHub ---> Jenkins (Docker) ---> Node.js Tests ---> Docker Build ---> Automated Deploy
```

See [docs/architecture.md](docs/architecture.md) for the detailed system diagram and beginner-friendly explanation.

## Documentation
- [Architecture](docs/architecture.md) — How GitHub, Jenkins, Node.js, and Docker connect
- [Installation Guide](docs/installation.md) — Prerequisites and local environment setup
- [Development Guide](docs/development.md) — Branching, commits, testing, and daily workflow
- [Learning Notes](docs/learning-notes.md) — Plain-English explanations of DevOps concepts
- [Security Reviews](docs/reviews/phase-5-security-review.md) — Phase 5 security findings & practical hardening
- [Technical Decision Records (ADRs)](docs/adr/0001-tech-stack.md) — Why we chose each tool
- [Project Roadmap](.planning/ROADMAP.md) & [Progress State](.planning/STATE.md) — GSD phase tracking

## Quick Start (Docker Compose — Recommended)
Requires **Docker Desktop** (or Docker Engine with Docker Compose).

```powershell
docker compose up -d --build
docker compose ps
```

Verify the endpoints:
- `GET http://localhost:3000/health` — Service health, uptime, and ISO timestamp
- `GET http://localhost:3000/api/info` — Application name, version, environment, and Node.js version

Stop and remove the container:
```powershell
docker compose down
```

## Quick Start (Local Node.js)
1. Copy `.env.example` to `.env` (optional — defaults to port `3000`).
2. Install dev dependencies and run checks:
   ```powershell
   npm install
   npm run lint
   npm test
   npm start
   ```

## Quick Start (Jenkins CI Controller)
See [jenkins/README.md](jenkins/README.md) for full setup details.
```powershell
docker compose -f jenkins/docker-compose.yml up -d --build
```
- Web UI: `http://localhost:8080` (Pipeline job `end-to-end-cicd-automation` runs `Jenkinsfile`)
- Stop controller (preserves `jenkins_home` volume): `docker compose -f jenkins/docker-compose.yml down`

## Project Status
- **Phase 1:** Foundation & Standards *(Complete)*
- **Phase 2:** Node.js Application & Automated Testing *(Complete)*
- **Phase 3:** Docker Containerization *(Complete)*
- **Phase 4:** Jenkins & GitHub CI Integration *(Complete)*
- **Phase 5:** Automated Deployment & Verification *(Complete on `feat/automated-deployment` — Build #6 `SUCCESS`, rollback verified in Build #5; pending PR into `main`)*
