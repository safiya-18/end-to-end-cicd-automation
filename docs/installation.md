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
5. *(Coming in Phase 3–4)* Start the containerized app and local Jenkins controller with Docker Compose.
