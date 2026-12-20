# Final Deployment and Verification Report

**Project:** Subscription Tracking System - Team 5
**Owner:** Mona Hamdane - DevOps & CI/CD Engineer
**Sprint:** 4
**Verification date:** 18 December 2026

## 1. Deployment Overview

The Subscription Tracking System supports two deployment environments:

- Live cloud deployment using Render.
- Local containerized deployment using Docker Compose.

Docker Compose provides a reproducible deployment environment and serves as the fallback for the jury demonstration.

## 2. Container Architecture

The application uses a multi-stage Docker build based on node:22-alpine.

The three build stages are:

1. Frontend builder: installs dependencies and builds the React application.
2. Backend builder: installs dependencies and compiles TypeScript.
3. Runtime: installs production backend dependencies and serves the compiled application.

The Express backend serves both the API and frontend on the same origin.

SQLite provides database storage. Mailpit captures emails in the local environment.

The application runs under a non-root user inside the production image.

## 3. One-Command Startup

From a clean repository clone, execute:

    docker compose up --build

No manual npm installation or .env file is required.

For detached execution with health verification:

    docker compose up --build -d --wait

On Linux or WSL, sudo may be required if the user does not have access to the Docker socket.

See ../../RUN.md for the jury quick-start guide.

## 4. Services and Ports

| Service | Port | Address |
|---|---|---|
| Application and API | 8000 | http://localhost:8000 |
| Health endpoint | 8000 | http://localhost:8000/health |
| Mailpit web interface | 8025 | http://localhost:8025 |
| Mailpit SMTP | 1025 | localhost:1025 |

## 5. Environment Variables

| Variable | Local default | Production requirement |
|---|---|---|
| NODE_ENV | production | production |
| PORT | 8000 | Hosting platform port |
| STATIC_DIR | frontend/dist | frontend/dist |
| DB_PATH | /data/subscriptions.db | Persistent database path |
| JWT_SECRET | Unset | Secure secret of at least 32 characters |
| AUTH_TEST_TOKENS | Unset | off or unset in production |
| SMTP_URL | smtp://mailpit:1025 | Valid SMTP provider URL |
| MAIL_FROM | Team 5 <no-reply@example.com> | Verified sender |
| APP_URL | http://localhost:8000 | Public application URL |
| REMINDER_INTERVAL_MINUTES | 60 | 60 |

Local defaults are provided by docker-compose.yml.

The .env.example file documents optional configuration.

Production credentials must be stored as hosting platform secrets and must never be committed to Git.

## 6. Database Persistence

SQLite stores application data at:

    /data/subscriptions.db

Docker Compose mounts the named sts-data volume at /data.

The volume preserves registered accounts, subscriptions and other stored application data across container restarts and recreation.

Restart the application:

    docker compose restart app

Recreate the containers without deleting stored data:

    docker compose down
    docker compose up -d --wait

Verify database integrity:

    docker compose exec app sqlite3 /data/subscriptions.db "PRAGMA integrity_check;"

Expected result: ok

WARNING: docker compose down -v deletes the database volume.

For database backup and recovery, see [Database documentation - Section 5](../sprint-3/database.md#5-backup-and-recovery), which describes SQLite's online `.backup` procedure and restoration with the application stopped.
## 7. Independent Local Verification

Verification was performed on 18 December 2026 using a fresh clone of develop.

Verified commit: 07e5d12
Environment: Windows Subsystem for Linux
Docker Engine: 29.10.1
Docker Compose: v5.8.1

| Verification | Result |
|---|---|
| Clean repository clone | PASS |
| Startup without .env | PASS |
| Single-command Docker build | PASS |
| Frontend production build | PASS |
| Backend production build | PASS |
| Production image creation | PASS |
| Application container health | PASS |
| Mailpit container health | PASS |
| API health endpoint | PASS - HTTP 200 |
| Production test tokens disabled in startup configuration | PASS |
| Account registration and authentication | PASS |
| Subscription creation | PASS |
| Persistence after application restart | PASS |
| Persistence after container recreation | PASS |
| SQLite database integrity | PASS - ok |

Initial Docker build duration: approximately 71 seconds.

Cached rebuild duration: approximately 3 seconds.

### Persistence Test Data

- Subscription: Sprint 4 Persistence Test
- Billing cycle: Monthly
- Price: 150 TRY
- Next renewal: 20 December 2026
- Expected monthly total: 150 TRY
- Expected yearly total: 1800 TRY

The account and subscription remained available after container restart and recreation, as confirmed during manual verification.

The SQLite integrity check returned ok.

Final verification against the release commit on main remains pending.

## 8. CI/CD Verification

GitHub Actions provides automated validation through:

- App CI
- Contract CI
- E2E Smoke
- Compose Smoke

Following the merge of PR #178 into develop, the following integration workflows passed:

| Workflow | Run | Result |
|---|---|---|
| Contract CI | 381 | PASS |
| App CI | 185 | PASS |
| Compose Smoke | 12 | PASS |
| E2E Smoke | 105 | PASS |

Integration commit: 07e5d12

The Compose Smoke workflow verifies clean-checkout startup, application availability, authentication, subscription storage, password reset email delivery and database persistence.

Workflow: .github/workflows/compose-smoke.yml

Verification script: scripts/compose_smoke.py

## 9. Live Deployment

Hosting platform: Render Free

Live URL:
https://subscription-tracking-system.onrender.com

The live deployment uses the production Docker image.

Production configuration requires:

- Production authentication settings.
- A secure JWT_SECRET.
- Valid SMTP credentials for real email delivery.
- Correct APP_URL for password reset links.
- A functioning health endpoint.

### Live Email Configuration

Brevo SMTP was configured manually through the Render
dashboard environment variables during Sprint 3, using
port 2525.

The SMTP_URL secret is not declared in render.yaml.
Its absence from the repository configuration does not
mean that SMTP is disabled on the deployed service.

On 18 December 2026, a test reminder email was successfully
delivered to the registered email inbox without changing
the existing Render environment configuration.

Live password-reset email delivery and automatic scheduled
reminders have not yet been reverified for Sprint 4.

Final release deployment verification remains pending.

## 10. Known Limitations

### Render Free Storage

Render Free does not provide persistent disk storage.

The 1 GB persistent disk declared in render.yaml represents the intended paid-instance configuration and is not available on the current Free plan.

The live SQLite database is stored on an ephemeral filesystem.

Redeployments, container restarts and service spin-down may cause loss of:

- Registered accounts.
- Subscriptions.
- Budgets.
- Notification preferences.

Uptime monitoring does not guarantee database persistence.

The project continues using Render Free without upgrading to a paid plan.

### Live Email Delivery

Live email delivery depends on the hosting platform's
network restrictions and the configured SMTP provider.

The existing Brevo SMTP configuration successfully
delivered a test reminder email on 18 December 2026.

Future hosting restrictions or SMTP configuration changes
could affect delivery. Live email availability is not
guaranteed.

Docker Compose with Mailpit is the recommended environment
for reproducible email demonstrations during the jury
presentation.

### Local Authentication Sessions

Without a configured JWT_SECRET, existing authentication sessions will become invalid after restarting the server.

Users can sign in again using their existing accounts.

A stable JWT_SECRET is recommended when persistent authentication sessions are required.

### Docker Permissions

Linux and WSL users require permission to access the Docker socket.

During independent verification, Docker commands were executed using sudo because the current terminal session had not loaded the updated Docker group membership.

This is an environment permission issue, not an application defect.

### Mailpit Security

Mailpit is intended for local email testing.

Its unauthenticated interface must not be exposed publicly.

## 11. Jury Demonstration and Fallback

Primary demonstration:

1. Verify the live application health endpoint.
2. Prepare a demonstration account.
3. Load sample data.
4. Demonstrate subscription management.
5. Demonstrate dashboard, calendar, forecast and budget features.

Email reminders and password recovery will be demonstrated
using Docker Compose and Mailpit to avoid dependence on
external SMTP availability during the presentation.

Docker fallback:

1. Build the application before the presentation.
2. Download the required Docker images in advance.
3. Start the local Docker Compose environment.
4. Open http://localhost:8000.
5. Configure email reminders and send a test email.
6. Verify the reminder email in Mailpit.
7. Request a password reset.
8. Open the password-reset email in Mailpit and complete
   the account recovery process.

For an offline demonstration, the required images must already be available locally.

The local Docker environment provides persistent SQLite storage and does not depend on the availability of Render.

## 12. Final Acceptance Checklist

- [x] Clean-clone Docker startup verified on develop.
- [x] Production Docker build verified.
- [x] Application health verified.
- [x] Account authentication verified.
- [x] SQLite persistence verified.
- [x] SQLite integrity verified.
- [x] Post-merge develop integration CI passed.
- [x] Known deployment limitations documented.
- [x] Jury quick-start instructions prepared.
- [x] Docker fallback instructions prepared.
- [ ] Final release verification on main.
- [x] Live test reminder email delivery verified on 18 December 2026.
- [ ] Live password-reset email delivery reverified.
- [ ] Live automatic scheduled reminders reverified.
- [ ] Final live deployment verification.
- [ ] Documentation reviewed and merged.

## 13. References

- ../../RUN.md
- ../../README.md
- ../../Dockerfile
- ../../docker-compose.yml
- ../../.env.example
- ../sprint-3/deployment.md
- ../sprint-3/database.md
- ../sprint-3/authentication.md
- ../sprint-3/reminders.md
