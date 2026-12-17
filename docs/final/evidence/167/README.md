# #167 · Selected candidate evidence

**DRAFT — FINAL VERIFICATION PENDING** · 17 December 2026

This directory is the PR-sized evidence set. The original local archive is separate. The checksums cover all files in this directory except the manifest itself. Run `sha256sum -c SHA256SUMS` here using Git Bash. Preserve LF for text files.

## Reading the records

- [commits.txt](commits.txt) records the baseline and four PR heads. [build.txt](build.txt), [vitest.txt](vitest.txt), [coverage.json](coverage.json) and [smoke.csv](smoke.csv) describe the combined candidate. Smoke IDs follow assertion order. [Mobile list](13-mobile-list.png) shows the 390 px layout.
- [regression.csv](regression.csv) maps the requirement, expectation, observation, result, issue and evidence. [browser.json](browser.json) extracts observations by build. The key `all` denotes the local combined candidate. Message arrays include text, permission, request count, created objects and worker calls. Denial records include permission, button count, guidance presence and checkbox state. Worker calls and marker counts are aggregated without account identifiers.
- [accessibility.csv](accessibility.csv) has 48 rows. A `quick-` prefix denotes Quick Start. The document columns list rule IDs. Target decisions are from axe. Contrast values use a separate pixel calculation. [axe.json](axe.json) retains representative failures and incomplete checks. [Partial save](quick-en-393-light-solid.png) shows the first row saved and the second in error.
- [draft-results.txt](draft-results.txt) covers a later opt-in experiment. Keep it separate from the historical suite counts.

## Reconstruct the recorded candidate

Use a disposable checkout with Git, Node.js 22.17.0, Python 3.12 and a fresh environment. The commands below use Git Bash from the repository root. Keep the report checkout available for the draft script. Use the recorded SHAs even if branch names advance. The smoke CSV retains the original feature numbers in the check labels. The S4-E IDs identify individual checks. If any object is missing, fetch the listed PR refs and confirm the objects before proceeding.

```bash
set -e
report="$PWD/docs/final"
base=$(awk 'NR==1 {print $1}' "$report/evidence/167/commits.txt")
git fetch origin develop refs/pull/173/head refs/pull/174/head refs/pull/175/head refs/pull/176/head
work=$(mktemp -d)
git worktree add --detach "$work/candidate" "$base"
cd "$work/candidate"
for sha in $(awk 'NR>1 {print $1}' "$report/evidence/167/commits.txt"); do
  git diff "$base...$sha" -- src/frontend > "$work/$sha.diff"
  git apply --3way "$work/$sha.diff"
done
git diff --cached --check
git diff --cached --stat
(cd src/frontend && npm ci && npm run build && npm run test:coverage -- --no-file-parallelism --testTimeout=30000 --reporter=verbose)
(cd src/backend && npm ci && npm run build)
python -m pip install playwright==1.66.0 pillow==13.0.0
python -m playwright install chromium --only-shell
npm install --prefix "$work/axe" axe-core@4.11.1 --no-audit --no-fund
```

Expect nine changed frontend files. For final verification use the agreed release SHA in a fresh checkout and skip applying PR diffs. Record new versions, output and SHA separately.

## Run local production smoke and drafts

Continue in the same Git Bash session with port 9157 free. The temporary database and credentials are unique to this run.

```bash
export PORT=9157 NODE_ENV=production REMINDER_INTERVAL_MINUTES=0
export DB_PATH="$(python -c 'import os,sys; print(os.path.abspath(sys.argv[1]))' "$work/test.db")"
export STATIC_DIR=../frontend/dist
export JWT_SECRET="$(python -c 'import secrets; print(secrets.token_hex(36))')"
unset SMTP_URL
(cd src/backend && exec node dist/server.js) > "$work/server.log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
export E2E_URL=http://127.0.0.1:9157/
curl --retry 15 --retry-connrefused --retry-delay 1 -fsS "${E2E_URL}health"
E2E_SHOTS="$work/shots" python src/frontend/e2e/smoke_test.py
python "$report/regression-drafts/browser_cases.py" --port 9157 --axe "$work/axe/node_modules/axe-core/axe.min.js"
```

The draft exits nonzero on unresolved accessibility results. Run in a dedicated shell and exit it after the trial. Do not reuse its database or publish server logs.

## Repeat the focused checks

1. Use separate fresh builds of develop, each PR and the candidate. With actual permission denied, simulate a stale granted read and observe a native error. Verify that failure replaces success. Send twice and dispatch the first error last. In EN and TR simulate a default response, retry, then verify real denied behavior separately.
2. Create one and three subscriptions due tomorrow. Enable device notifications. Force the constructor to throw, delay worker delivery by 2.5 seconds and load two or three tabs in one context. Count tags, reject once, restore the real worker, reload twice and inspect daily markers. Close the lock holder before completion and reopen. Repeat with another synthetic account.
3. For first charge, set a monthly renewal within an active trial and compare the list date with the first forecast payment after the end date. The historical fixture used 25 and 31 December 2026. Move both dates forward together when necessary.
4. With Chrome 159 Pixel 5 emulation, three subscriptions and a successful worker test, run axe-core 4.11.1 on the 393 px notification text. For the matrix use Chromium 160, both languages, light/dark and glass/solid at 393×851, 768×1024 and 1366×768. Repeat with two Quick Start rows and abort only the second POST. Scan the document, retain incomplete results and compare screenshots before and after making the target text transparent. For each changed pixel compute (lighter relative luminance + 0.05) / (darker + 0.05), including parent opacity. Use the minimum against 4.5. Keep pixel and axe decisions separate.

## S4-D160B follow-up on 17 December 2026

[Per-trial counts](open-tabs.csv) use develop, PR #175 and the local combined build (all). The base and input columns identify source revisions. The QA fixtures came from 1eeb570. Run twice per build with a temporary SQLite database, real Express backend and fresh Chromium context at 393 x 851 with Web Locks. Use synthetic accounts and seed the same-origin session through the draft page fixture.

1. In tab 1 (EN), start two due reminders for A. Hold the first worker call and accept the second. Delay all successful calls by 1250 ms.
2. Open B in tab 2 (TR) with a matching subscription name and distinct ID. Wait for its marker. Reject A's held call once and wait for lock release. Only two markers should exist.
3. Keep both tabs open. Restore A in tab 3 (EN). Wait for three markers and another 1600 ms. Open tab 4 as A and observe for two seconds.
4. Sum accepted calls by tag across all four histories. Expect one per item, one rejection and zero extra calls in tab 4. acceptedByTab lists cumulative counts in opening order. Marker counts alone can hide duplicates.

These are controlled worker calls, without OS delivery or interactive login. Six trials of one scenario add no cases to the headline totals.

## Six-PR candidate update

Use [the input manifest](six-inputs.json) to apply the six frontend diffs in numeric order to the stated base in an isolated checkout. Use the same build and smoke instructions above, with a fresh SQLite database per build. The earlier commands and original draft output refer to four PRs. For the original script use QA revision 1eeb570. The updated draft requires #186. [Suite excerpts](six-suites.txt), [full smoke labels](six-smoke.txt), [coverage](six-coverage.json), [notification observations](six-notifications.json) and [draft output](six-draft.txt) describe separate runs. The draft exited 1 on inconclusive contrast.

[Matrix](six-matrix.csv) uses six for the local candidate. 182 and 183matrix are targeted checks. The 161-page and 182-page rows are full document scans. Do not add targeted checks to the 48 scans. For the [partial save](six-quick.png), submit two rows, abort the second POST, then retry. Expect A, B, B. The standalone #185 minimum was 5.484:1. The combined minimum includes #176. For #186 verify the [dialog flows](six-dialogs.json), reject malformed email without a PUT and verify a single successful PUT survives reload.

[Incomplete observations](six-incomplete.csv) contain one row per view and selector. Quick Start accounts for 80 and Reminders for 72. Repeat on Chromium 160 with EN/TR, light/dark, glass/solid at 393×851, 768×1024 and 1366×768 CSS px. Scroll the target into view. Compare stable element screenshots before and after setting only -webkit-text-fill-color to transparent. Compare computed foreground to the lowest-contrast background among pixels with a channel change above 30. Require opaque ancestors and more than ten changed pixels. MEETS describes only the sampled contrast. Preserve axe INCOMPLETE for overlaps, image backgrounds and potential occlusion. Inspect clipping and native control states on the release device separately.
