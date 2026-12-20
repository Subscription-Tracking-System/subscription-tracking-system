# Staging acceptance follow-up, 20 December 2026

[Staging](https://sts-sprint4-staging.onrender.com/) returned HTTP 200 for the application and /health (status ok). [Browser log](checks.json) covers 17:31:52 to 17:31:57 UTC on Windows with headless Chromium 160.0.8195.19, en-US. [Empty reset form](forgot.png).

The release handoff identifies Render deployment `dep-dcjvi5ifngtc73f7r8og` at `8c75825818afccaabfd2094bbb6c0728ca6c6c02`. Git confirms candidate `98093f347c820b0c231f297715200a120cc7fc19` is an ancestor and all 13 changed paths are Markdown documentation. The public checks corroborate the frontend build. They cannot independently bind the backend or deployment ID to a commit.

Each asset entry records HTTP status, served SHA-256 and raw equality with the [candidate manifest](../dec20/assets.json). Seven matched exactly. Removing carriage returns from the candidate service worker, web manifest and HTML reproduced all three remaining served hashes. For HTML we reconstructed the local build from the existing develop output with the candidate JS and CSS filenames and verified its raw hash against the manifest before normalization.

## S4-M01

All six [Redmi checksums](../redmi-local/SHA256SUMS) verified. [Initial capture](../redmi-local/device.json) and [follow-up](../redmi-local/delivery.json) cover localhost:9184 via USB on Redmi 13C, Android 15, Chrome 158.0.8127.107. The [tester account](../redmi-local/README.md) reports the installed app's Android permission was initially off. The trace shows origin denial at 15:44:03 UTC and WebAPK permission granted at 15:46:04 UTC. It lacks an independent pre-change WebAPK setting capture. Android recorded visibility and a tap at 18:48:47.845 local time (UTC+3). Local delivery and tap PASS. Staging banner remains NOT VERIFIED.

## Password reset

**Staging PASS, manual test by Mona Hamdane.** [Mona's report](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#issuecomment-7892540556), posted 20 December 2026 at 18:54:01 UTC, identifies the exact staging URL, deployed SHA and deployment ID above. The [release owner's submission record](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/706c616b7d3c7e2ab1ac6f6d362ce9e39400586e/SUBMISSION_INFO) corroborates the result.

Mona received a real Brevo reset email for an authorized account. The link opened staging and she changed the password. Login succeeded with the new password, failed with the old password and succeeded again with the new password.

The timestamp is the comment time. The report provides no device, browser, exact execution time or synthetic account creation details. The screenshot and Chromium log above cover only the earlier form check. QA did not submit a separate request and [requested a dedicated inbox](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167#issuecomment-7893430391) for an independent repeat. Production delivery remains unverified. Docker/Mailpit remains the local demo fallback.
