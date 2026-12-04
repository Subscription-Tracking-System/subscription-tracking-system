# Local accounts: sign-up and sign-in (release 1)

Contract `api/openapi.yaml` **v0.6.0** (additive). Owner of the implementation: Furkan Uğurlu.

## 1. Why

The Sprint 1 auth stub (`docs/sprint-1/auth-stub.md`) gives every user of the UI the same fixed token
`test-token-user-1`. That is fine on a developer's machine, but on a public URL everybody would see and
change the same subscriptions. The team's own rules already ask for more:

- `auth-stub.md`: *"The stub must be disabled in any shared or public deployment"* and *"a real provider can
  replace [the stub] without changing the API contract"*.
- `docs/sprint-2/quality-measures.md`, **NFR-SEC-04**: zero active test tokens on the public deployment.

This change keeps every existing operation as it is and adds local accounts, so the live demo can switch the
test tokens off.

## 2. What the user sees

- Without a session the app opens on **Sign in**, with a link to **Create account** (TR/EN switch on the screen).
- After signing in, the header shows a sign-out button (its tooltip names the account).
- Each account has its own subscriptions, budget, reminders and settings; a new account starts empty.
- The session lasts 7 days. When it ends, the app goes back to Sign in with the notice "Your session has ended".
- The reminder dialog suggests the account e-mail as the reminder address.

## 3. API (contract v0.6.0)

| Operation | Method and path | Token | Result |
|---|---|---|---|
| `registerAccount` | `POST /auth/register` | not needed | 201 `{token, expiresAt, user}`; 400 invalid e-mail or password; 409 `EMAIL_TAKEN` |
| `login` | `POST /auth/login` | not needed | 200 `{token, expiresAt, user}`; 400; 401 `INVALID_CREDENTIALS`; 429 `TOO_MANY_ATTEMPTS` |
| `getCurrentUser` | `GET /auth/me` | Bearer | 200 `{id, email}` (email is null for the test users) |

Every other operation is unchanged: it needs `Authorization: Bearer <token>` with the token from sign-up or
sign-in (or, in development only, a Sprint 1 test token).

## 4. Security decisions

| Topic | Decision |
|---|---|
| Passwords | 8 to 128 characters. Stored only as a salted **scrypt** hash (`N=16384, r=8, p=1`, 16-byte random salt), compared in constant time. Never logged or returned. |
| Tokens | JWT signed with **HS256** (the contract already said `bearerFormat: JWT`). Claims `iss`, `sub` (user id), `iat`, `exp` (7 days). Altered, expired or foreign tokens get 401. |
| Secret | `JWT_SECRET`, at least 32 characters, kept as a platform secret, never in the repository. Without it a random secret is made at each start (sign-ins end on restart). |
| Account discovery | Unknown e-mail and wrong password get the same 401 and take the same time (a dummy hash is checked). |
| Guessing passwords | After 5 failed sign-ins for an e-mail within 15 minutes: 429 until the 15 minutes are over. |
| E-mail | Unique regardless of letter case (`email_key`), also as a database constraint. |
| Test tokens | `AUTH_TEST_TOKENS=on|off`. Default **off when `NODE_ENV=production`**, on otherwise (development and the automated tests). |
| Ownership | Unchanged: the user id comes only from the token; another user's subscription is a 404. |

Not in release 1 (documented limitations): password reset, e-mail verification, changing the password,
deleting an account, signing out on the server (a token stays valid until it expires).

## 5. Storage

Migration **v3** (`src/backend/src/db/migrations.ts`) adds the `accounts` table. The `users` table and all
existing data stay as they are.

```mermaid
erDiagram
  users ||--o| accounts : "signs in with"
  accounts {
    text user_id PK
    text email
    text email_key UK
    text password_hash
    text created_at
  }
```

## 6. Running it (for Mona, #86)

| Variable | Value on the live deployment |
|---|---|
| `NODE_ENV` | `production` (switches the test tokens off) |
| `JWT_SECRET` | a random secret of 32+ characters, e.g. `openssl rand -base64 48`, stored as a platform secret |
| `AUTH_TEST_TOKENS` | leave unset (or `off`) |

Check after deploying: `curl -i <live-url>/subscriptions -H "Authorization: Bearer test-token-user-1"` must
answer **401**. The server log says `Sign-in: accounts only (test tokens are off)`.

## 7. Tests

- Backend `tests/auth.test.ts` (on in-memory and SQLite storage): password hashing, token signing and every
  rejection case, sign-up, duplicate e-mail in any case, validation, sign-in, same answer for unknown e-mail,
  the 5-attempt limit and its reset, separate data per account, test tokens on/off, expired and foreign
  tokens, both account stores, simultaneous sign-ups.
- `tests/contract-responses.test.ts`: every status of the three operations matches the contract.
- `tests/test_contract.py`: only sign-up and sign-in work without a token; credential rules.
- Frontend `src/components/auth.test.tsx`: sign-in, sign-up, input checks, every error message, Turkish,
  session after reload, sign-out without the previous user's data, expired session, reminder e-mail prefill.
  `src/i18n/coverage.test.tsx` now also visits the sign-in screen and the reminders dialog in both languages.
- e2e smoke test (production mode, test tokens off): sign-up, wrong password refused, sign-in, then the full flow.
