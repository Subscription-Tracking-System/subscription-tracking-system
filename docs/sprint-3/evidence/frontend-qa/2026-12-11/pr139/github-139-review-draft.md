### Review decision · Request changes

Independent frontend QA on `73290e8fe278a1fcdeb1a111cbdd10b0d6919264` used installed Windows Chrome 158.0.8127.108, a Vite development server and a production build, local SQLite and synthetic accounts. Matrix: EN/TR × 1366 × 768 desktop and 390 × 844 mobile emulation.

1. **Valid reset links show Sign in in development (4/4 reproduced).** The address loses the token and the reset form never appears. The production control opened the form in 4/4 cases. Please move URL cleanup out of the state initializer and add a regression check with the app's React StrictMode wrapper. See `AuthScreen.tsx` around `takeResetToken`.
2. **Request a new link exits the flow when a session is active (4/4 reproduced in production).** After the API returns `400 INVALID_RESET_TOKEN`, the button shows the workspace instead of the email form. Signed-out recovery worked for invalid, expired and used links. Please keep the email form mounted when the user chooses this recovery action. See `AuthScreen.tsx` around `switchMode` and the reset routing in `App.tsx`.

**Other results:** 32/40 Chrome scenarios passed overall. The successful production scenarios covered the localized form, email validation and neutral confirmation, valid/invalid/expired/used links, short and overlong password rejection, password confirmation, automatic sign-in, old-password rejection and new-password login, desktop/mobile layout and keyboard operation. Frontend Vitest **237/237**, production build passed.

Old-session invalidation and concurrent reset lifecycle are separate backend QA handoff items for Baran. Live SMTP delivery is a deployment acceptance item for Mona. The email checks used the local log transport.

[Main Chrome matrix](password-reset/results.json) · [Supplementary matrix](password-reset-supplement/results.json) · [Backend handoff](backend-qa-handoff-en.md)
