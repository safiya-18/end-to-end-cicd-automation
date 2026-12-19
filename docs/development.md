# Development Guide

## Git Branching Strategy (Simplified GitHub Flow)
- `main`: Always clean, tested, and deployable.
- `feat/<name>`: New features (e.g., `feat/health-endpoint`)
- `fix/<name>`: Bug fixes (e.g., `fix/docker-port-binding`)
- `ci/<name>`: Jenkins or pipeline changes (e.g., `ci/jenkinsfile-test-stage`)
- `docs/<name>`: Documentation updates (e.g., `docs/architecture-diagram`)

## Commit Message Convention (Conventional Commits)
Format: `<type>(<scope>): <short imperative summary>`

Examples:
- `chore(repo): initialize project structure and planning docs`
- `feat(app): add /health endpoint`
- `test(app): add integration tests for health route`
- `ci(jenkins): add docker build stage`

## Daily Commands (Windows & Linux)
- `npm start` — Starts the API server (loads `.env` if present)
- `npm run lint` — Runs ESLint across all JavaScript files
- `npm test` — Runs unit and integration tests via `node --test`

## Engineering Standards
- Keep modules small, focused, and easy to read.
- Never hardcode secrets, tokens, or passwords.
- Write or update automated tests for every new behavior.
- Update `docs/learning-notes.md` whenever you learn a new DevOps concept.
