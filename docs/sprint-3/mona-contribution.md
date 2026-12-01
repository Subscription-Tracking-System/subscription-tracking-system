# Mona Hamdane Sprint 3 Contribution (#44, #59, #86)

**Role:** DevOps & CI/CD Engineer  
**Project:** Subscription Tracking System (SENG 321)  
**Sprint:** Sprint 3  

---

## 1. Assigned Tasks & Deliverables

| Task | Deliverable | Verification |
| :--- | :--- | :--- |
| Dockerize frontend + backend (`node:22-alpine`, build frontend first then backend, `STATIC_DIR=frontend/dist`, `PORT=8000`, `DB_PATH=/data/subscriptions.db`, `/health` check) | [Dockerfile](../../Dockerfile), [.dockerignore](../../.dockerignore) | Built and smoke-tested in GitHub Actions `App CI` (`docker` job) |
| Orchestrate app + persistent `/data` volume + Mailpit (`SMTP_URL=smtp://mailpit:1025`, UI `:8025`) | [docker-compose.yml](../../docker-compose.yml), [.env.example](../../.env.example) | Validated via `docker compose --env-file .env.example config` in CI |
| Update GitHub Actions CI for tests, builds, and **>= 50% test coverage gate** | [.github/workflows/app-ci.yml](../../.github/workflows/app-ci.yml) | Runs automatically on push/PR; fails build if line, statement, function, or branch coverage < 50% |
| Configure production environment & persistent-disk hosting templates (`NODE_ENV=production`, `JWT_SECRET`, `/data`) | [render.yaml](../../render.yaml), [fly.toml](../../fly.toml), [deployment.md](deployment.md) | Automated CI check confirms `NODE_ENV=production` returns `401` for `test-token-user-1` and SQLite persists across container restart |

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

## 4. Live Deployment Status

Deployment configurations with persistent `/data` disk mounting (`render.yaml`, `fly.toml`, and Railway instructions in [deployment.md](deployment.md)) are ready. Live deployment requires signing into the chosen cloud provider (Render, Fly.io, or Railway), provisioning the `/data` persistent disk, setting `NODE_ENV=production` and a 32+ character `JWT_SECRET`, and verifying `curl -i <live-url>/subscriptions -H "Authorization: Bearer test-token-user-1"` returns `401`.
