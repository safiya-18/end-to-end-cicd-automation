# ADR-0001: Core Technology Stack

- **Date:** 2026-12-19
- **Status:** Accepted

## Context
We are building an industry-oriented CI/CD learning project on Windows with Docker Desktop installed. We need a stack that is realistic, beginner-friendly, and avoids cluttering the host OS.

## Decision
1. **Application:** Node.js (using built-in `node:test` or minimal Express) — fast startup, minimal boilerplate, easy to test.
2. **CI/CD Orchestrator:** Jenkins running inside a Docker container — industry-standard Pipeline-as-Code (`Jenkinsfile`) without installing Jenkins services directly on Windows.
3. **Containerization:** Docker & Docker Compose — consistent runtime between local dev and deployment.
4. **Source Control:** Git + GitHub using Simplified GitHub Flow and Conventional Commits.

## Consequences
- **Positive:** Clean host machine, reproducible builds, and clear separation between app code, container config, and pipeline code.
- **Trade-off:** Running Jenkins locally in Docker means GitHub webhooks require either a relay (like `smee.io`) or manual/polled triggers during local testing.
