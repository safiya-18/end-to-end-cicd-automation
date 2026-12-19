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
- [Technical Decision Records (ADRs)](docs/adr/0001-tech-stack.md) — Why we chose each tool
- [Project Roadmap](.planning/ROADMAP.md) & [Progress State](.planning/STATE.md) — GSD phase tracking

## Quick Start (Local Node.js)
1. Copy `.env.example` to `.env` (optional — defaults to port `3000`).
2. Install dev dependencies and run checks:
   ```powershell
   npm install
   npm run lint
   npm test
   npm start
   ```
3. Available endpoints:
   - `GET /health` — Service health, uptime, and ISO timestamp
   - `GET /api/info` — Application name, version, environment, and Node.js version

## Project Status
- **Phase 1:** Foundation & Standards *(Complete)*
- **Phase 2:** Node.js Application & Automated Testing *(Complete on `feat/nodejs-api`)*
- **Next:** Phase 3 — Containerization with Docker
