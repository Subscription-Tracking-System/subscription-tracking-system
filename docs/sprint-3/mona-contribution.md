# Mona Hamdane Sprint 3 Contribution (#64, #69, #86, #59, #44)

**Role:** DevOps & CI/CD Engineer  
**Project:** Subscription Tracking System (SENG 321)  
**Sprint:** Sprint 3  
**Assigned GitHub Issues:** `#86` (primary DevOps), `#64` (DB Docker volume & persistence deployment), `#69` (Mailpit / SMTP infrastructure), `#59`, `#44`

---

## 1. Assigned Tasks & Deliverables

| Issue / Task | Deliverable | Verification |
| :--- | :--- | :--- |
| **#86 / #44** — Dockerize frontend + backend (`node:22-alpine`, build frontend first then backend, `STATIC_DIR=frontend/dist`, `PORT=8000`, `DB_PATH=/data/subscriptions.db`, `/health` check) | [Dockerfile](../../Dockerfile), [.dockerignore](../../.dockerignore) | Built and smoke-tested in GitHub Actions `App CI` (`docker` job) |
| **#64** — Persistent DB infrastructure, `/data` volume, backup/recovery docs, and container restart persistence | [docker-compose.yml](../../docker-compose.yml), [deployment.md](deployment.md), [database.md](database.md) | Automated CI `docker` job verifies SQLite `/data/subscriptions.db` survives container stop/recreate |
| **#69** — Email reminder infrastructure via Mailpit (`SMTP_URL=smtp://mailpit:1025`, web UI `:8025`, `MAIL_FROM`, `REMINDER_INTERVAL_MINUTES`) | [docker-compose.yml](../../docker-compose.yml), [.env.example](../../.env.example), [deployment.md](deployment.md) | Validated via `docker compose --env-file .env.example config` in CI |
| **#86 / #59** — Update GitHub Actions CI for tests, builds, and **>= 50% test coverage gate** | [.github/workflows/app-ci.yml](../../.github/workflows/app-ci.yml) | Runs automatically on push/PR; fails build if line, statement, function, or branch coverage < 50% |
| **#86 / #59** — Configure production environment & persistent-disk hosting templates (`NODE_ENV=production`, `JWT_SECRET`, `/data`) | [render.yaml](../../render.yaml), [fly.toml](../../fly.toml), [deployment.md](deployment.md) | Automated CI check confirms `NODE_ENV=production` returns `401` for `test-token-user-1` |

---

## 2. CI Coverage & Container Gate Verification

The updated `.github/workflows/app-ci.yml` executes three jobs on every push to `main`/`develop` and every pull request:

1. **`backend`**: Type-checks, compiles TypeScript (`npm run build`), runs Vitest + Supertest (`npm run test:coverage`) across both in-memory and SQLite repositories, enforces `>= 50%` coverage across lines/statements/functions/branches, and uploads `backend-coverage-report`.
2. **`frontend`**: Installs dependencies, runs Vitest + React Testing Library with V8 coverage, enforces `>= 50%` coverage across lines/statements/functions/branches, builds the production Vite bundle (`npm run build`), and uploads `frontend-coverage-report`.
3. **`docker`**: Validates `docker-compose.yml`, builds `Dockerfile`, checks Node.js >= 22.13, starts the container with `NODE_ENV=production`, `JWT_SECRET`, and a persistent `/data` volume, and asserts:
   - `GET /health` -> `200 {"status":"ok"}`
   - `GET /` -> serves `frontend/dist/index.html`
   - `GET /subscriptions` with `Authorization: Bearer test-token-user-1` -> `401`
   - User registration + subscription creation survives container stop/recreate on the `/data` volume.

---

## 3. Published PR & CI Evidence

- **Pull Request:** [#94](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/94) (base: `feature/91-local-accounts`, closes #86)
- **App CI Run (passing):** [Run 46714492123](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/46714492123)
  - **Backend coverage:** Lines `99.85%`, Statements `99.85%`, Functions `96.71%`, Branches `97.39%` (all >= 50% PASS)
  - **Frontend coverage:** Lines `98.45%`, Statements `98.45%`, Functions `91.76%`, Branches `88.63%` (all >= 50% PASS)
  - **Docker job:** Node.js `22.23.5`, `GET /health` ok, `STATIC_DIR=frontend/dist` ok, production `test-token-user-1` returned `401`, SQLite persistence across container restart verified
- **Contract CI Run (passing):** [Run 46714491951](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/46714491951)

---

## 4. Live Deployment Verification

- **Live URL:** https://subscription-tracking-system.onrender.com (Render Web Service, Docker runtime from `Dockerfile`)
- **Post-deployment verification (1 December 2026):**
  - `GET https://subscription-tracking-system.onrender.com/health` -> **`200 OK`** (`{"status":"ok"}`)
  - `GET https://subscription-tracking-system.onrender.com/` -> **`200 OK`** (serves built React UI via `STATIC_DIR=frontend/dist`)
  - `GET https://subscription-tracking-system.onrender.com/subscriptions` with `Authorization: Bearer test-token-user-1` -> **`401 Unauthorized`** (`UNAUTHORIZED`, confirming `NODE_ENV=production` disables Sprint 1 dev test tokens)
- **Known limitation of free hosting tier:** Render's `$0` Free instance spins down after ~15 minutes of inactivity (first request wakes it up in ~50s) and uses ephemeral storage instead of a paid persistent disk; persistent `/data` storage across container restarts is verified in `docker-compose.yml` (`sts-data:/data`), `render.yaml`, `fly.toml`, and the automated GitHub Actions `docker` job.
