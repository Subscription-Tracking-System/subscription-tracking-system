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
