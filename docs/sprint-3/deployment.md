# Sprint 3 Deployment & Container Guide (#44, #59, #86)

**Owner:** Mona Hamdane (DevOps & CI/CD Engineer)  
**References:** [database.md](database.md), [reminders.md](reminders.md), [authentication.md](authentication.md), [mvp-integration.md](mvp-integration.md)

---

## 1. Container Architecture

The production image ([Dockerfile](../../Dockerfile)) uses a 3-stage `node:22-alpine` build (Node.js 22.13+ is required for the built-in `node:sqlite` engine):

1. **Frontend build (`frontend-builder`)**: Installs `src/frontend` dependencies (`npm ci`) and builds the static React bundle (`npm run build` -> `dist/`).
2. **Backend build (`backend-builder`)**: Installs `src/backend` dependencies (`npm ci`) and compiles TypeScript (`npm run build` -> `dist/`).
3. **Runtime image (`runtime`)**: Installs production backend dependencies only (`npm ci --omit=dev`), copies `dist/` and `frontend/dist/`, creates `/data` owned by the non-root `node` user, and configures `HEALTHCHECK` against `GET /health`.

Serving the frontend from Express via `STATIC_DIR=frontend/dist` puts UI and API on the same origin, avoiding CORS issues and keeping deployment to a single container.

---

## 2. Environment Variables

| Variable | Default in Docker | Live Production Requirement | Purpose |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | `production` | **Must be `production`** | Disables Sprint 1 test tokens (`test-token-user-1`/`-2`). |
| `JWT_SECRET` | _(unset locally)_ | **Must be set (32+ chars)** | Signs HS256 session tokens. Generate with `openssl rand -base64 48`; store only as a platform secret, never in Git. |
| `AUTH_TEST_TOKENS` | _(derived from `NODE_ENV`)_ | Leave unset or `off` | Explicitly toggles Sprint 1 test tokens (`on` / `off`). |
| `DB_PATH` | `/data/subscriptions.db` | `/data/subscriptions.db` | SQLite database file path on a persistent volume. |
| `STATIC_DIR` | `frontend/dist` | `frontend/dist` | Built frontend directory served by Express. |
| `PORT` | `8000` | `8000` (or platform `$PORT`) | HTTP listening port. |
| `SMTP_URL` | `smtp://mailpit:1025` | Provider SMTP URL (secret) | When unset, reminder e-mails are written to stdout logs (`transport: "log"`). |
| `APP_URL` | `http://localhost:8000` | **Public URL of the app**, e.g. `https://subscription-tracking-system.onrender.com` | Base of the link in password reset e-mails (contract v0.7.0). |
| `MAIL_FROM` | `Team 5 <no-reply@example.com>` | Sender address | `From` header for reminder e-mails. |
| `REMINDER_INTERVAL_MINUTES` | `60` | `60` | Background reminder check interval (`0` disables scheduler). |

---

## 3. Running Locally with Docker Compose & Mailpit

Copy `.env.example` to `.env` (optional; defaults work out of the box, and `.env` is ignored by Git):

```sh
cp .env.example .env
# Optional: generate a local JWT_SECRET so logins survive container restarts
openssl rand -base64 48
```

Start the application and Mailpit:

```sh
docker compose up --build -d
```

- **App & API:** `http://localhost:8000`
- **Health check:** `http://localhost:8000/health` -> `200 {"status":"ok"}`
- **Mailpit Web UI:** `http://localhost:8025` (captures every reminder e-mail sent to `smtp://mailpit:1025`)
- **Persistent SQLite volume:** `sts-data` mounted at `/data` inside the `app` container.

### Verifying Persistence & Mailpit Locally

1. Open `http://localhost:8000`, register an account, and add a subscription.
2. Open the bell icon -> **Reminders** -> enter an e-mail address, enable e-mail reminders, save, and click **Send a test e-mail**.
3. Open `http://localhost:8025` to confirm the e-mail arrived in Mailpit.
4. Restart the container (`docker compose restart app`) or recreate it (`docker compose down && docker compose up -d`) and verify the account and subscription are still present.

The **Compose smoke** workflow (`.github/workflows/compose-smoke.yml`) runs these checks automatically on every pull request and push to `develop` / `main`, starting from a clean checkout without `.env`: `docker compose up --build`, UI and JavaScript bundle served, sign-up, a subscription stored in SQLite, the password reset e-mail in Mailpit with an `APP_URL` link, and the data still there after `docker compose restart app` and after `docker compose down` / `up`. To run the same checks by hand after `docker compose up --build -d`: `python3 scripts/compose_smoke.py setup`, then `docker compose restart app`, then `python3 scripts/compose_smoke.py verify`.

---

## 4. Live Cloud Deployment (Persistent Disk Required)


> **Current live demo limitation:** The application is hosted on
> Render's Free plan, which does not support persistent disks.
> The persistent disk configuration described below represents
> the intended deployment architecture, not the current live setup.

Because SQLite stores state in `/data/subscriptions.db`,
the hosting platform must attach a persistent disk/volume
at `/data` (otherwise data is lost on redeploy or restart).

### Option A: Render (`render.yaml`)

1. Push the branch with `Dockerfile` and `render.yaml` to GitHub.
2. In Render Dashboard: **New** -> **Blueprint** -> select the repository.
3. Render reads `render.yaml`, builds `./Dockerfile`, mounts a 1 GB persistent disk at `/data`, sets `NODE_ENV=production`, `DB_PATH=/data/subscriptions.db`, `STATIC_DIR=frontend/dist`, `PORT=8000`, `AUTH_TEST_TOKENS=off`, and auto-generates a secure `JWT_SECRET`.
4. `render.yaml` sets `APP_URL=https://subscription-tracking-system.onrender.com`; change it if the service gets another address.
5. (Optional) Add `SMTP_URL` and `MAIL_FROM` in the Render service's **Environment** secrets if live SMTP delivery is desired. Without them, reminder and password reset e-mails are only written to the service log.

### Option B: Fly.io (`fly.toml`)

```sh
fly launch --no-deploy
fly volumes create sts_data --size 1 --region fra
fly secrets set JWT_SECRET="$(openssl rand -base64 48)"
fly deploy
```

### Option C: Railway

1. Create a new project from the GitHub repository (Railway detects `./Dockerfile`).
2. Add a **Volume** mounted at `/data`.
3. Set environment variables:
   - `NODE_ENV=production`
   - `JWT_SECRET=<32+ char random secret from openssl rand -base64 48>`
   - `DB_PATH=/data/subscriptions.db`
   - `STATIC_DIR=frontend/dist`
   - `PORT=8000`
4. Set Healthcheck path to `/health` and generate a public domain.

---

## 5. Post-Deployment Verification Checklist

Run these checks immediately against the live URL (`<LIVE_URL>`):

```sh
# 1. Health check must return 200 {"status":"ok"}
curl -i <LIVE_URL>/health

# 2. Sprint 1 development test tokens MUST be disabled in production (must return 401)
curl -i <LIVE_URL>/subscriptions -H "Authorization: Bearer test-token-user-1"
```

Expected output for step 2:
- HTTP status `401 Unauthorized` (`UNAUTHORIZED`)
- Server logs contain: `Sign-in: accounts only (test tokens are off)`

---

## 6. Known Deployment Limitation — Data Persistence

The live MVP is hosted on Render's Free plan, which does not
support persistent disks. Therefore, the SQLite database is
stored on an ephemeral filesystem.

In the live demo, data is reset upon every deployment, server
restart, or spin-down following 15 minutes of inactivity.

### Serverless Persistence Note (Render)

On the free tier, the container's local storage is ephemeral.
Any redeployment or full container restart resets SQLite data.

Persistence is verified locally and in Docker (see S3-DB-01
in the test report), but is NOT guaranteed across Render
redeployments.

For the Sprint 3 live demo, data will be seeded immediately
before the demonstration, and merges will be frozen after
the final deployment to preserve state.

### Impact

- Registered user accounts may be lost.
- Subscriptions, budgets, and notification preferences may be lost.
- Users may need to register again.
- Previously issued password-reset links may become invalid.
- UptimeRobot monitoring does not guarantee data persistence.
   
### Current Decision

The team will continue using Render's Free plan for the Sprint 3
live demonstration without upgrading to a paid instance.

Persistent cloud storage remains a future infrastructure improvement.
Local Docker Compose deployments support persistent storage through
the named volume mounted at `/data`.
