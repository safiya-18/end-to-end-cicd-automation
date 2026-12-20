# Installation Guide

## Prerequisites
- **Git** (`2.x+`)
- **Node.js** (`v20+` LTS or newer; verified locally on `v24.22.3`, and inside Jenkins/API Docker containers on `v24.24.0`) & **npm**
- **Docker Desktop** (running daemon) & **Docker Compose** (`v5.8.1` verified)
- **GitHub Account** (for remote repository & pipeline triggers)

## Local Environment Setup
1. Clone the repository (once pushed to GitHub) and open the project folder.
2. Copy the environment template:
   ```powershell
   Copy-Item .env.example .env
   ```
   > **Never commit `.env` to Git.** It is already listed in `.gitignore`.

3. Install Node.js dependencies, run lint, and run tests:
   ```powershell
   npm install
   npm run lint
   npm test
   ```
4. Start the local API server (`http://localhost:3000` by default):
   ```powershell
   npm start
   ```
5. Start the containerized API with Docker Compose (requires Docker Desktop / Docker Engine running):
   ```powershell
   docker compose up -d --build
   docker compose ps
   ```
   Wait a few seconds for `STATUS` to show `(healthy)`, then test:
   ```powershell
   curl.exe http://localhost:3000/health
   curl.exe http://localhost:3000/api/info
   ```
   Stop the container when finished:
   ```powershell
   docker compose down
   ```

### Customizing the Host Port (`HOST_PORT`)
Inside the container, the API always listens on port `3000` so the Docker `HEALTHCHECK` stays consistent. If port `3000` is already in use on your machine, override `HOST_PORT` without changing container internals:
```powershell
$env:HOST_PORT="8080"; docker compose up -d
```
Or add `HOST_PORT=8080` to your local `.env` file. Then access the API at `http://localhost:8080/health`.

## Jenkins CI Controller Setup (Phase 4)
1. Start the Jenkins controller (`http://localhost:8080`):
   ```powershell
   docker compose -f jenkins/docker-compose.yml up -d --build
   ```
2. Retrieve the one-time initial admin password (never commit or store it in repo files):
   ```powershell
   docker compose -f jenkins/docker-compose.yml exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
   ```
3. In the browser setup wizard: choose **Install suggested plugins**, verify the **GitHub** plugin is installed, and create your admin user.
4. Create a **Pipeline** job named `end-to-end-cicd-automation` using **Pipeline script from SCM** (`Git`, repository `https://github.com/safiya-18/end-to-end-cicd-automation.git`, branch `*/feat/automated-deployment` before merging—use `*/main` only after Phase 5 is merged into `main`, script path `Jenkinsfile`).
5. Ensure no manual `npm start` or other container is occupying host port `3000` before triggering **Build Now**, because Jenkins deploys `cicd-app-api-1` to port `${HOST_PORT:-3000}:3000`.
6. Stop Jenkins without losing jobs/plugins (`jenkins_home` volume persists):
   ```powershell
   docker compose -f jenkins/docker-compose.yml down
   ```
See [jenkins/README.md](../jenkins/README.md) for security notes on `/var/run/docker.sock` and troubleshooting.
