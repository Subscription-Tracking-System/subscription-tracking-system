# Subscription Tracking System - Quick Start Guide

**Project:** Subscription Tracking System - Team 5
**Maintainer:** Mona Hamdane - DevOps & CI/CD Engineer

## 1. Prerequisites

- Git
- Docker Engine or Docker Desktop
- Docker Compose
- Internet access for the initial build
- Available ports: 8000, 8025 and 1025

Windows users can also use WSL.

## 2. Clone the Repository

```bash
git clone https://github.com/Subscription-Tracking-System/subscription-tracking-system.git
cd subscription-tracking-system
```

## 3. One-Command Startup

From the repository root, run:

    docker compose up --build

No .env file or manual npm installation is required.

If Docker socket access is denied on Linux or WSL, use sudo where permitted:

    sudo docker compose up --build

## 4. Access the Application

| Service | Address |
|---|---|
| Application and API | http://localhost:8000 |
| Health check | http://localhost:8000/health |
| Mailpit | http://localhost:8025 |
| SMTP server | localhost:1025 |

The health endpoint should return HTTP 200.

## 5. Demo Instructions

1. Register an account and sign in.
2. Load sample data or create subscriptions manually.
3. Explore the dashboard, calendar, forecast and budget.
4. Configure email reminders and send a test email.
5. Check email delivery through Mailpit.
6. Demonstrate password recovery.

Mailpit is the recommended environment for demonstrating
email reminders and password recovery during the jury
presentation, without relying on external SMTP delivery.

## 6. Stop and Restart

Stop the application:

    docker compose down

Restart the application:

    docker compose up -d --wait

SQLite data is stored in the sts-data named volume mounted at /data.

WARNING: Do not run docker compose down -v unless you intend to delete the stored data.

## 7. Environment Configuration

Default configuration is sufficient for local demonstrations.

Optional configuration:

    cp .env.example .env

Generate a secure JWT secret:

    openssl rand -base64 48

Set JWT_SECRET in .env to preserve authentication sessions across restarts.

Never commit .env or credentials.

Live production requires a secure JWT_SECRET and appropriate SMTP configuration.

## 8. Live Deployment and Offline Fallback

Live URL:
https://subscription-tracking-system.onrender.com

Render Free does not support persistent disks. Data may be lost after redeployments, restarts or service spin-down.

Use local Docker Compose as the fallback for the jury demonstration.

Build the application and download the required images beforehand for an offline demonstration.

## 9. Verification

Independently verified on 18 December 2026 against develop, commit 07e5d12.

- Clean-clone startup: Passed
- Initial Docker build: Approximately 71 seconds
- Application and Mailpit health: Passed
- API health endpoint: HTTP 200
- Account authentication: Passed
- Subscription creation: Passed
- SQLite persistence across restart and recreation: Passed
- SQLite integrity check: Passed

Final release verification on main is pending.

For detailed configuration and limitations, see docs/final/deployment.md.
