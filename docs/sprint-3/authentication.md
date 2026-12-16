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

Not in release 1 (documented limitations): e-mail verification, changing the password,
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

## 8. Forgot password (contract v0.7.0, additive)

### What the user sees

- **Sign in** has a **Forgot password?** link. It asks for the account e-mail and always answers with the same
  message ("If an account exists for …, a reset link is on its way"), so the screen never tells whether an
  address has an account.
- The e-mail (TR or EN, the language of the screen) holds the link `APP_URL/?reset=<token>`. It works **once**
  and for **30 minutes**.
- The link opens **Set a new password** (new password and the same again). The app removes the token from the
  address bar at once. After saving, the user is signed in.
- A used, expired or altered link shows "This reset link is invalid, already used or expired" with a
  **Request a new link** button.
- A link opened in a browser that is still signed in also opens the reset form; leaving it goes back to the
  workspace, saving it replaces the session.

### API

| Operation | Method and path | Token | Result |
|---|---|---|---|
| `requestPasswordReset` | `POST /auth/forgot-password` `{email}` | not needed | **202**, empty body, for every well-formed address; 400 malformed e-mail |
| `resetPassword` | `POST /auth/reset-password` `{token, password}` | not needed | 200 `{token, expiresAt, user}`; 400 `INVALID_INPUT` (password rules); 400 `INVALID_RESET_TOKEN` |

### Security decisions

| Topic | Decision |
|---|---|
| Account discovery | Same 202 for known and unknown addresses; the e-mail is sent in the background, so the time of the answer does not depend on the address. |
| Reset token | 32 random bytes (base64url). Only its **SHA-256** is stored (`password_resets.token_hash`), so a copy of the database cannot be used to reset a password. |
| Lifetime | 30 minutes, one use. Using a link removes every other open link of that user at once (before the new password is hashed), so of two links used at the same moment only one can set a password. They are removed once more right before the new password is saved, so a link requested while the password was being hashed does not survive either. A link is used up when it is checked: if saving the new password then fails (e.g. the database is down), the user asks for a new link; nothing is half-changed. |
| Abuse | At most 3 reset e-mails per address in 15 minutes; further requests still get 202 but send nothing. |
| Old sessions | Saving a new password records `accounts.password_changed_at`; session tokens issued before it get 401 (a stolen session ends with the reset). Tokens carry whole seconds, so the change counts from the **next whole second**: a session issued earlier in the same second is rejected too, and tokens issued after the reset start at that second. Each change is also at least one second after the previous one, so a second reset in the same second still ends the session the first reset gave out. A sign-in with the old password that was being checked while the reset saved the new one is refused (the stored hash is compared again before the session is issued). The failed sign-in counter of the address is cleared. |
| Link address | Built only from `APP_URL`, never from the request's `Host` header (no link to a foreign site). |
| Token in the browser | Read once when the screen opens, then removed from the address bar with `history.replaceState` in an effect, so it does not stay in the history. (Not in a state initializer: React StrictMode runs those twice in development, see #140.) |

### Storage

Migration **v4** adds `accounts.password_changed_at` and the table
`password_resets(token_hash PK, user_id, created_at, expires_at, used_at)`. Existing data stays as it is.

### Running it

| Variable | Value |
|---|---|
| `APP_URL` | the public address, e.g. `https://subscription-tracking-system.onrender.com` (set in `render.yaml`); default `http://localhost:<PORT>` |
| `SMTP_URL`, `MAIL_FROM` | as for reminders. Without `SMTP_URL` the e-mail, with its link, is written to the server log. With `docker compose up` it appears in Mailpit at http://localhost:8025. |
| `BREVO_API_KEY` | the live site: e-mails go through the Brevo API over HTTPS, because Render's free plan blocks SMTP ports (section 10). |

### Tests

- Backend `tests/password-reset.test.ts` (in-memory and SQLite): the whole flow, same answer for unknown
  addresses, one use, expiry, other links removed, old sessions rejected, the request limit.
- `tests/contract-responses.test.ts` and `tests/test_contract.py`: the two operations match the contract.
- Frontend `src/components/auth.test.tsx`: request form and its checks, reset form from the link (token removed
  from the address), password mismatch, invalid link with **Request a new link**, signed-in browser; under
  React StrictMode the reset form opens (#140) and **Request a new link** keeps the e-mail form in a signed-in
  browser (#141).
- Backend QA follow-up: a session issued in the same second as the reset is rejected; of two links used at
  the same moment only one succeeds.
- Backend QA of d27d61b (Baran): a second reset in the same second ends the first reset's session (A); a link
  requested during hashing does not outlive the reset (C); a sign-in with the old password overlapping a reset
  never leaves a working session (E, 12 runs in both orders).

## 9. Sessions whose account no longer exists

A session token is signed with `JWT_SECRET` and is not stored. If the server loses its database (for example a
restart on a host without a persistent disk at `/data`) but keeps the same `JWT_SECRET`, the browser still holds a
token with a valid signature for an account that is gone. Until this fix such a token was accepted: the user stayed
signed in, every list was empty and an action on a row still shown in the browser (for example Pause) answered
404 "Subscription not found".

The Auth Filter now also checks that the token's account exists. If it does not, the request gets **401
`UNAUTHORIZED`** and the frontend signs the user out with "Your session has ended. Please sign in again." The Sprint 1
test tokens are not affected (they have no account and are accepted only while `AUTH_TEST_TOKENS` is on).

This makes the situation clear to the user; it does not bring the data back. Keeping the data needs the persistent
disk described in `deployment.md` section 4.

Test: `tests/auth.test.ts`, "rejects a valid token whose account no longer exists" (memory and SQLite).

## 10. Reset e-mails on the live site (Render free plan)

**Why no e-mail arrived on the live site.** Render's free web services block outbound SMTP: ports 25, 465 and 587,
since September 2025 ([Render changelog](https://render.com/changelog/free-web-services-will-no-longer-allow-outbound-traffic-to-smtp-ports)).
The live service had no `SMTP_URL`, so reset e-mails went to the server log. Setting one would not have helped,
because the connection is blocked. Locally the flow works: `docker compose up --build` delivers the e-mail to
Mailpit, and the Compose smoke workflow checks it on every pull request.

**Fix.** `BrevoMailer` (`src/backend/src/mail/mailer.ts`) sends the same e-mail through the Brevo transactional
e-mail API, `POST https://api.brevo.com/v3/smtp/email`, over HTTPS (port 443). Render does not block HTTPS.
`createMailer` picks the transport:
1. `BREVO_API_KEY` set → Brevo.
2. Otherwise `SMTP_URL` set → SMTP.
3. Otherwise → server log.

The API contract is unchanged: `transport` is `"smtp"` for any real delivery. A refused e-mail never changes the
`202` answer of `/auth/forgot-password`. Only the reason (status and Brevo's message, never the key) is written to
the log. Reminder e-mails use the same transport.

**Set-up for the live site (once, about 5 minutes; Brevo's free plan sends 300 e-mails a day, no card needed):**
1. Create a free account at brevo.com. Under **Senders, Domains & Dedicated IPs → Senders**, add the team's
   sender address (for example a team Gmail) and confirm it from the e-mail Brevo sends.
2. Under **SMTP & API → API Keys**, create a key (it starts with `xkeysib-`).
3. Render dashboard → the service → **Environment**:
   - `BREVO_API_KEY` = the key;
   - `MAIL_FROM` = `Abonelik Takip <the confirmed address>`.

   Save. Render redeploys, and the log shows `E-mails: Brevo e-mail API`.
4. Check: **Forgot password** with a registered address → the e-mail arrives with a
   `https://subscription-tracking-system.onrender.com/?reset=…` link.

Without a confirmed sender, Brevo refuses the e-mail (`Brevo e-mail API answered 400: …` in the Render log). Keep the
key only in Render's environment, never in the repository.

Tests: `tests/brevo-mailer.test.ts` covers:
- the request sent to Brevo (URL, `api-key` header, sender, recipient, subject, text, timeout);
- the error message, without the key;
- network failure;
- `MAIL_FROM` parsing;
- the transport order;
- the start-up line without secrets;
- forgot password end to end through Brevo with the `APP_URL` link;
- a refused e-mail still answers `202`.

`tests/ops.test.ts` covers reading `BREVO_API_KEY`.
