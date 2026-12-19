# End-to-End CI/CD Automation Platform

## What This Is
An industry-oriented learning project demonstrating a complete Continuous Integration and Continuous Deployment (CI/CD) pipeline using **Node.js**, **GitHub**, **Jenkins**, and **Docker**.

## Core Value
Every code push is automatically tested, packaged into a clean Docker image, deployed, and health-checked — with beginner-friendly documentation explaining *why* each piece exists.

## Key Constraints
- **Minimal & Modular (Ponytail):** Smallest complete implementation without unnecessary abstractions or unused dependencies.
- **No Hardcoded Secrets:** All credentials, tokens, and environment-specific values live in `.env` (git-ignored) or Jenkins Credentials Manager.
- **Learning-First:** Every architectural choice and pipeline stage is documented in plain English (`docs/learning-notes.md` and `docs/adr/`).
