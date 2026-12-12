# Password-reset links open Sign in in the React StrictMode development build

**Candidate** · PR #139 at `73290e8fe278a1fcdeb1a111cbdd10b0d6919264`
**Environment** · Installed Windows Chrome 158.0.8127.108, Vite development server and local production bundle, local SQLite and synthetic accounts.

1. In the Vite development build, request a password reset for a synthetic account.
2. Open the valid link emitted by the local log mailer.

**Expected:** The new-password form opens and the reset parameter is removed from the address bar.

**Actual:** The reset parameter is removed, but the page shows Sign in in **4/4** EN/TR desktop/mobile cases. The same flow opens the reset form in the production bundle in **4/4** cases.

The state initializer in `AuthScreen.tsx` calls `history.replaceState`. React 18 StrictMode invokes the initial render again, after the URL value has already been removed. Keep the initial token read free of side effects and scrub the address after the read. Cover this path with the app's StrictMode wrapper.

[Chrome evidence](password-reset/results.json) · [Feature #138](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/138) · [PR #139](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/139)
