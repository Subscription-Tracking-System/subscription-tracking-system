# Subscription Tracking System

Track recurring subscriptions in one place and see their combined monthly
commitment in TRY, USD, or EUR. The planned web interface supports Turkish and
English.

This branch contains the Sprint 1 project foundation: an API contract,
integration decisions, repository guidance, and automated contract checks.
Sprint 2 adds interactive prototype and user-flow documentation. Sprint 3 turns the
backend/frontend in `src/backend/` and `src/frontend/` into a working MVP: the React UI uses the
Express API for every operation (see `docs/sprint-3/mvp-integration.md`).

## First release scope

- Create, list, view, update, and delete user-owned subscriptions.
- Track MONTHLY or YEARLY billing and ACTIVE, PAUSED, or CANCELLED status.
- Keep each subscription's original TRY, USD, or EUR currency.
- Show the monthly equivalent in a selected base currency using fixed mock rates.
- Support TR/EN interface localization and localized API errors.
- Use a local authentication stub with the same boundary as a future provider.

Live banking, payment processing, automated cancellation, renewal notifications,
forecasts, appointments, and live exchange-rate integrations are deferred.

## Run the app

**One command (Docker):** from a fresh clone, with Docker installed:

```sh
docker compose up --build
```

The app (UI + API + SQLite) is at http://localhost:8000; e-mails (reminders, password reset links) are caught
by Mailpit at http://localhost:8025. No `.env` file is needed. Data is kept in the `sts-data` volume:
`docker compose down` keeps it and `docker compose down --volumes` deletes it. The **Compose smoke** workflow
(`.github/workflows/compose-smoke.yml`, `scripts/compose_smoke.py`) checks this on every pull request. More:
`docs/sprint-3/deployment.md`.

**Without Docker:** Node.js 22. Development: `npm ci && npm run dev` in `src/backend` (API on port 8000) and in
`src/frontend` (UI on http://localhost:5173). One process serving UI and API, as in production:

```sh
cd src/frontend && npm ci && npm run build
cd ../backend && npm ci && npm run build && STATIC_DIR=../frontend/dist npm start   # http://localhost:8000
```

Details, environment variables and deployment notes: `docs/sprint-3/mvp-integration.md`.
Persistent storage (`DB_PATH`): `docs/sprint-3/database.md`. E-mail reminders (`SMTP_URL`): `docs/sprint-3/reminders.md`.
Sign-up and sign-in (`JWT_SECRET`, `AUTH_TEST_TOKENS`): `docs/sprint-3/authentication.md`.

## Validate the contract

Use Python 3.12. Create and activate an isolated environment before installing
the pinned validation dependencies.




```sh
python -m venv .venv
