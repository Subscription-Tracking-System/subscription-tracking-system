# Request a new link leaves the reset flow when a session is already active

**Candidate** · PR #139 at `73290e8fe278a1fcdeb1a111cbdd10b0d6919264`
**Environment** · Installed Windows Chrome 158.0.8127.108, local production build, SQLite and synthetic accounts.

1. Start with an active session in the browser.
2. Open an invalid password-reset link and submit matching valid-length passwords.
3. In the localized invalid-link alert, activate **Request a new link**.

**Expected:** The email form opens so the user can request another reset link.

**Actual:** The workspace opens and the email form disappears in **4/4** EN/TR desktop/mobile cases. The same action opens the email form when the browser has no session. The API correctly returned `400 INVALID_RESET_TOKEN` in both paths.

Keep the authentication screen mounted when switching from reset to forgot mode. Preserve the workspace return when the user explicitly leaves the flow. Add a signed-in regression case.

[Chrome evidence](password-reset/results.json) · [Feature #138](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/138) · [PR #139](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/139)
