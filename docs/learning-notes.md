# Learning Notes

A beginner-friendly journal of DevOps concepts encountered in this project.

## Phase 1: Foundation & Standards
- **Why `.gitignore` and `.env.example`?**
  Real passwords, API keys, and local settings belong in `.env` (which `.gitignore` blocks from ever being uploaded to GitHub). `.env.example` safely shows other developers *which* variables they need without exposing real values.
- **Why Technical Decision Records (ADRs)?**
  Teams forget *why* they picked Tool A over Tool B six months later. An ADR is a 1-page note recording the context, choice, and trade-offs.
- **Why Conventional Commits?**
  Prefixing commits with `feat:`, `fix:`, `ci:`, or `docs:` makes Git history readable at a glance and allows tools to auto-generate changelogs.
