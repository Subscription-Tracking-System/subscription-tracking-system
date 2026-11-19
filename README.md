# Subscription Tracking System

Track recurring subscriptions in one place and see their combined monthly
commitment in TRY, USD, or EUR. The planned web interface supports Turkish and
English.

This branch contains the Sprint 1 project foundation: an API contract,
integration decisions, repository guidance, and automated contract checks.
Sprint 2 adds interactive prototype and user-flow documentation, plus a backend/frontend scaffold (`src/backend/`, `src/frontend/`) that follows the contract; it is not a finished or deployed product.

## First release scope

- Create, list, view, update, and delete user-owned subscriptions.
- Track MONTHLY or YEARLY billing and ACTIVE, PAUSED, or CANCELLED status.
- Keep each subscription's original TRY, USD, or EUR currency.
- Show the monthly equivalent in a selected base currency using fixed mock rates.
- Support TR/EN interface localization and localized API errors.
- Use a local authentication stub with the same boundary as a future provider.

Live banking, payment processing, automated cancellation, renewal notifications,
forecasts, appointments, and live exchange-rate integrations are deferred.

## Validate the contract

Use Python 3.12. Create and activate an isolated environment before installing
the pinned validation dependencies.

```sh
python -m venv .venv