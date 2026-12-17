# Sprint 3: MVP integration (Furkan Uğurlu)

Owner: Furkan Uğurlu (Implementation & Integration Engineer). Issue: #57. Bugs: #53, #54, #55.
Contract: `api/openapi.yaml` v0.4.0. Architecture: `docs/architecture/architecture.md`.

This page records what the first working version of the app (MVP) does, how to run it, how it is checked,
and what the rest of the team needs from it (deployment, tests, review, requirements).

The features added later in Sprint 3 (categories, free trials, payment calendar and reminders, savings assistant,
12-month forecast, simulator, budget, popular services; contract v0.5.0) are described in `docs/sprint-3/scope-addition.md`.
The numbers below are those of the MVP in PR #61.

## 1. What the MVP does

The React UI calls the Express API for every operation. Nothing is simulated in the browser.

| User story / requirement | UI action | API operation |
|---|---|---|
| US-02, FR-02 Add a subscription | *Add subscription* form | `POST /subscriptions` (201, 400, 401, 409) |
| FR-03 List and view | Dashboard, *Subscriptions* list, status filter chips | `GET /subscriptions` |
| US-05, FR-04 Edit | *Edit* form (sends only changed fields) | `PATCH /subscriptions/{id}` (200, 400, 404, 409) |
| FR-06 Pause, resume, cancel | *Pause* / *Resume* / *Mark as cancelled* | `PATCH /subscriptions/{id}` with `status` |
| US-05, FR-05 Delete | *Delete* → confirmation, or *Mark as cancelled* to keep history | `DELETE /subscriptions/{id}` (204, 404) |
| US-03, FR-07, FR-08 Monthly total | Dashboard total and active count, refreshed after every change | `GET /dashboard/summary` |
| US-06, FR-09, FR-10 Base currency | Base currency selector (TRY default, saved in the browser) | `GET /dashboard/summary?baseCurrency=` |
| US-01, FR-01, FR-11 Language | TR/EN switch in the header and in the form; saved in the browser; no reload | every call sends `Accept-Language: tr-TR` or `en-US` |
| FR-12 Ownership | All data scoped to the token's user | `Authorization: Bearer <token>` on every call |

Error handling in the UI: validation errors next to the field (and focus moves to the first one), 409 under the name field,
401 and network problems as a banner with *Retry*. Shown errors are translated again when the language changes.

## 2. Business rules in the code

| Rule | Where | Test |
|---|---|---|
| Only ACTIVE subscriptions count (BR-04) | `src/backend/src/services/dashboard-service.ts` | `tests/dashboard-service.test.ts` |
| MONTHLY counts once, YEARLY / 12 (BR-03, NFR-REL-02) | `src/backend/src/domain/subscription.ts` | same |
| Fixed rates TRY 1, USD 50, EUR 56, rate(from, to) = rate[from] / rate[to] (BR-08) | `src/backend/src/rates/exchange-rate-provider.ts` | same |
| No intermediate rounding; final total 2 decimals, half up (NFR-REL-01) | `summarize()` in the Dashboard Service | same, plus 3000 random portfolios against exact BigInt arithmetic |
| Unique name per user after trim + case-insensitive (BR-05, NFR-REL-03) | Subscription Service + `save()` in the repository | `tests/subscription-service.test.ts`, `tests/api.test.ts` |
| Other users' or unknown ids → 404 (BR-06) | Subscription Service | `tests/api.test.ts` |
| New subscriptions are ACTIVE; DELETE is permanent (FR-02, BR-07) | Subscription Service | `tests/api.test.ts` |

Rounding fix found in Sprint 3: the Sprint 2 scaffold converted each subscription with 40 significant digits and summed the results.
When the parts are non-terminating decimals but their sum is exactly a half cent, that can round the wrong way. Example:
0.04 TRY/year + 0.13 USD/year in TRY is (0.04 + 6.5) / 12 = 0.545 → **0.55**; the old code returned 0.54.
The Dashboard Service now keeps every term as an exact fraction and divides once at the end.

The documented fixture still gives TRY 899.50, USD 17.99, EUR 16.06 (`api/examples/monthly-summary.json`).

## 3. Sprint 2 QA bugs (#53, #54, #55)

All three are fixed in the React app **and** in the HTML prototype (`prototype/index.html`).

| Issue | Cause | Fix |
|---|---|---|
| #53 Language switching clears form data | The prototype rebuilt the form from saved values that were only updated on submit. | Values are kept in state on every keystroke (prototype) / in component state that survives re-renders (React). A TR/EN switch is now inside the form, because the page behind the dialog is no longer reachable (#54). Shown validation messages are stored as keys, so they are translated too. Clicking the backdrop no longer discards typed input. |
| #54 Keyboard focus escapes the modal | No focus trap; the page behind stayed focusable. | The page behind an open dialog is `inert` and `aria-hidden`; Tab and Shift+Tab cycle inside the dialog (WAI-ARIA dialog pattern). |
| #55 Escape does not restore focus | Focus was not returned when the dialog closed. | Escape, Cancel and the backdrop close the dialog and return focus to the button that opened it. If that button no longer exists (e.g. the row was deleted), focus goes to the page heading. |
| #183 (Sprint 4) `form[role="dialog"]` | Reminders, Monthly budget and Add / Edit subscription put `role="dialog"` on the `<form>`; axe-core: "ARIA role dialog is not allowed for given element". | The dialog role, `aria-modal`, name, description and `aria-busy` are on a `<div>`; the `<form>` (submit, `noValidate`) is inside it. Focus trap, Escape and focus return use the same element as before. Test: `src/components/dialog-semantics.test.tsx`. |

### Regression steps (for Baran's regression plan)

Viewport 390 × 844, English. Same steps in `npm run dev` (React app) and `prototype/index.html`.

1. **#53** Open *Add subscription*, type `QA Spotify` and `99.99`. Tab to the **TR** button inside the form and press Enter.
   Expected: title *Abonelik ekle*, both values still there, focus stays on TR. Then clear the name and Save: the error shows in Turkish;
   switch to EN: the same error shows in English.
2. **#54** Open *Add subscription*, focus *Save*, press Tab repeatedly. Expected: focus goes to the TR button at the top of the form
   and never reaches the header, navigation or page behind. Shift+Tab on the first control goes to *Save*.
3. **#55** Focus *Add subscription*, press Enter, then Escape. Expected: dialog closed, `document.activeElement` is *Add subscription*.
   For a row: focus its *Delete*, Enter, Escape → focus is back on that *Delete*. Confirm a deletion → focus is on the page heading.

Automated: `src/frontend/src/components/dialogs.test.tsx` (14 tests), the `#53`/`#54`/`#55` checks in
`prototype/tests/prototype_check.py` and in `src/frontend/e2e/smoke_test.py`.

Note on the design files: the Figma file and the PNG frames in `prototype/screens/` stay the approved Sprint 2 baseline. The only
visual difference in the current build is the small TR/EN switch in the top-right corner of the add/edit form.
`SCREENS_OUT=<folder> python prototype/tests/prototype_check.py` renders the current state without overwriting the baseline.

## 4. Run it

Requirements: Node.js 22 (CI uses 22; 20 also works), npm.

**Development** (two terminals; the Vite dev server forwards `/subscriptions` and `/dashboard` to the API):

```sh
cd src/backend  && npm ci && npm run dev    # API  http://localhost:8000
cd src/frontend && npm ci && npm run dev    # UI   http://localhost:5173
```

**Production-like, one process, one URL** (this is what a container should run):

```sh
cd src/frontend && npm ci && npm run build                 # -> src/frontend/dist
cd src/backend  && npm ci && npm run build                 # -> src/backend/dist
STATIC_DIR=../frontend/dist PORT=8000 npm start            # UI + API on http://localhost:8000
```

Data is kept in memory: it starts empty and is lost when the API restarts.

## 5. Deployment handoff (for Mona, #44 and #59)

The app is ready to be put in a container; the Dockerfile and `docker-compose.yml` are Mona's task. What the code provides:

| Need | Provided |
|---|---|
| Production start without dev tools | `npm run build` compiles to `dist/`; `npm start` = `node dist/server.js`; runtime needs only `express` and `decimal.js` (`npm ci --omit=dev`) |
| Port and interface | `PORT` (default 8000), `HOST` (default `0.0.0.0`) |
| Health check | `GET /health` → `200 {"status":"ok"}`, no token needed |
| Clean stop | `SIGTERM` / `SIGINT`: open requests finish, then exit |
| One container for UI + API | `STATIC_DIR=/path/to/frontend/dist`: the API also serves the UI on the same origin. No CORS and no build-time API URL needed. |
| UI and API on different hosts (e.g. Vercel + Render) | Build the UI with `VITE_API_BASE=https://<api-host>`; start the API with `CORS_ORIGINS=https://<ui-host>` (comma-separated list) |

Steps a single-image build has to perform (checked without Docker on Node 22: install, build, start with runtime dependencies only,
then the end-to-end run in section 6 against it):

1. Frontend: `npm ci` and `npm run build` in `src/frontend` → `src/frontend/dist`.
2. Backend: `npm ci` and `npm run build` in `src/backend` → `src/backend/dist`.
3. Runtime image: `src/backend/package*.json` + `npm ci --omit=dev`, `src/backend/dist`, and the frontend `dist` folder.
4. Start: `node dist/server.js` with `STATIC_DIR` pointing to the frontend `dist`, `PORT` from the platform, health check `/health`.

CI (`.github/workflows/app-ci.yml`, owned by Mona) needs no change for this PR: `npm run build` still type-checks first, and
`npm run test:coverage` still runs the backend tests.

## 6. Tests and coverage

| Suite | Command | Result on this branch |
|---|---|---|
| Backend unit + API + contract (vitest, supertest) | `cd src/backend && npm run test:coverage` | 71 tests, 100% lines, 96.6% branches |
| Frontend unit + component (vitest, Testing Library) | `cd src/frontend && npm test` | 57 tests |
| End-to-end, real UI + real API in Chrome | `python src/frontend/e2e/smoke_test.py` (see the file header) | 35/35 checks |
| Prototype (render, overflow, behaviour, #53–#55) | `SCREENS_OUT=/tmp/frames python prototype/tests/prototype_check.py` | 180/180 checks |

`tests/contract-responses.test.ts` validates every API response of a full CRUD + dashboard scenario against the schemas in
`api/openapi.yaml` and fails if the API returns a status the contract does not document (NFR-MNT-01).
Frontend coverage reporting and the 50% CI gate are Pelin's and Mona's tasks (#58, #59); this PR adds no coverage tooling to the frontend.

## 7. Architecture alignment (for Ece's review)

The backend now has one module per component of the C4 level 3 diagram and the class diagram:

| Component | File in `src/backend/src/` |
|---|---|
| Locale Resolver → Auth Filter (order as decided) | `http/locale.ts`, `http/auth.ts` (`AuthStub` interface, `LocalAuthStub`) |
| Request Validator | `http/validation.ts` |
| Subscriptions / Dashboard Controller | `http/subscriptions-controller.ts`, `http/dashboard-controller.ts` |
| Problem Mapper | `http/problem.ts` |
| Subscription Service, Dashboard Service | `services/` |
| Name Normalizer, `Subscription.monthlyPrice()` | `domain/` |
| Exchange Rate Provider + FixedRateProvider | `rates/exchange-rate-provider.ts` |
| Subscription Repository (interface + in-memory) | `repository/subscription-repository.ts` |

Differences from the class diagram, kept on purpose:

- Repository methods take `userId` (`save(userId, sub)`, `delete(userId, id)`) so every access is scoped to the owner.
- `ExchangeRateProvider.rate()` returns an exact fraction (numerator / denominator) instead of one decimal, so the total is divided once (section 2).
- `nextId()` on the repository creates ids, so a database can create them later.
- Operational routes (`/health`, static UI, CORS) are outside the contract and run before the Locale Resolver.

## 8. Known limitations of the MVP (input for Berrin's SRS section)

- **Storage is in memory** in this MVP. Resolved later in Sprint 3: SQLite storage with `DB_PATH` (#65, `database.md`).
- **Authentication is the local stub** (`test-token-user-1`, `test-token-user-2`) in this MVP. Resolved later in Sprint 3: local accounts with
  sign-up and sign-in, and the test tokens off on a public deployment (NFR-SEC-04, `authentication.md`).
- **Exchange rates are fixed test values** (`sprint-1-fixed-v2`: 1 USD = 50 TRY, 1 EUR = 56 TRY), not market rates. The dashboard says so in plain words.
- **`Accept-Language` must be exactly `tr-TR` or `en-US`** (contract v0.4.0). The UI always sends one of them; other clients get 400.
- **No 500 or price limits in the contract yet**; proposed for v0.5.0 in #45. The API already answers unexpected errors with a
  `500 INTERNAL_ERROR` problem without internal details.
- Open product decisions pinned by tests until Berrin decides: Q4 (Turkish İ/ı in duplicate names) and Q5 (any status can change to any other).
