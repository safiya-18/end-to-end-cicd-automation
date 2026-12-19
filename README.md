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

## Project Status
Currently completing **Phase 1: Foundation & Standards**. Application code, Dockerfiles, and Jenkins pipelines will be built in Phases 2–5.
