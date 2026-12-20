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

## Docker Commands
- `docker build -t cicd-automation-api:local .` — Build the production image locally
- `docker compose up -d --build` — Build (if needed) and start the `api` container in the background
- `docker compose ps` — Check container status and `(healthy)` health check state
- `docker compose logs -f api` — Stream container logs
- `docker compose exec api id` — Verify the container runs as non-root `uid=1000(node)`
- `docker compose down` — Stop and remove the container and default Compose network

## Jenkins CI/CD Commands
- `docker compose -f jenkins/docker-compose.yml up -d --build` — Start Jenkins controller (`http://localhost:8080`)
- `docker compose -f jenkins/docker-compose.yml ps` — Check Jenkins container status
- `docker compose -f jenkins/docker-compose.yml logs -f jenkins` — Stream Jenkins controller logs
- `docker compose -f jenkins/docker-compose.yml down` — Stop Jenkins (keeps `jenkins_home` volume)
- **Trigger & Inspect a Build:** Open `http://localhost:8080` → `end-to-end-cicd-automation` → **Build Now** → click the build number → **Console Output**.

## Automated Deployment (`cicd-app`) Commands
- `docker compose -p cicd-app ps` — Check status and `(healthy)` state of the Jenkins-deployed container (`cicd-app-api-1`)
- `docker compose -p cicd-app logs -f api` — Stream deployed API logs
- `docker images cicd-automation-api` — Inspect `:latest` and `:previous` rollback image tags
- `docker compose -p cicd-app down` — Stop and remove the Jenkins-deployed container and network

## Engineering Standards
- Keep modules small, focused, and easy to read.
- Never hardcode secrets, tokens, or passwords.
- Write or update automated tests for every new behavior.
- Update `docs/learning-notes.md` whenever you learn a new DevOps concept.
