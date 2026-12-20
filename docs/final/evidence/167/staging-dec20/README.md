# Staging acceptance follow-up, 20 December 2026

[Staging](https://sts-sprint4-staging.onrender.com/) returned HTTP 200 for the application and /health (status ok). [Browser log](checks.json) covers 17:31:52 to 17:31:57 UTC on Windows with headless Chromium 160.0.8195.19, en-US. [Empty reset form](forgot.png).

The release handoff identifies Render deployment `dep-dcjvi5ifngtc73f7r8og` at `8c75825818afccaabfd2094bbb6c0728ca6c6c02`. Git confirms candidate `98093f347c820b0c231f297715200a120cc7fc19` is an ancestor and all 13 changed paths are Markdown documentation. The public checks corroborate the frontend build. They cannot independently bind the backend or deployment ID to a commit.

Each asset entry records HTTP status, served SHA-256 and raw equality with the [candidate manifest](../dec20/assets.json). Seven matched exactly. Removing carriage returns from the candidate service worker, web manifest and HTML reproduced all three remaining served hashes. For HTML we reconstructed the local build from the existing develop output with the candidate JS and CSS filenames and verified its raw hash against the manifest before normalization.

## S4-M01

All six [Redmi checksums](../redmi-local/SHA256SUMS) verified. [Initial capture](../redmi-local/device.json) and [follow-up](../redmi-local/delivery.json) cover localhost:9184 via USB on Redmi 13C, Android 15, Chrome 158.0.8127.107. The [tester account](../redmi-local/README.md) reports the installed app's Android permission was initially off. The trace shows origin denial at 15:44:03 UTC and WebAPK permission granted at 15:46:04 UTC. It lacks an independent pre-change WebAPK setting capture. Android recorded visibility and a tap at 18:48:47.845 local time (UTC+3). Local delivery and tap PASS. Staging banner remains NOT VERIFIED.

## Password reset

The form opened. No authorized test address and accessible inbox were available for this run. No submission, delivery verdict, link validation, password change or login. Staging remains open pending mailbox access. No staging SMTP limitation has been accepted.
