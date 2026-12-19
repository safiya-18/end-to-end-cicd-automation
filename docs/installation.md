# Installation Guide

## Prerequisites
- **Git** (`2.x+`)
- **Node.js** (`v20+` LTS or newer; verified on `v24.22.3`) & **npm**
- **Docker Desktop** (running daemon) & **Docker Compose**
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
