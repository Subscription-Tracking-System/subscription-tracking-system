# Lighthouse report (PR E)

Lighthouse 12.8.2 in headless Chromium, run against the production build served as in the Docker image (one Node process for the UI and the API, SQLite). Machine: the local verification environment. Date: 7 December 2026. Each page was run once, so scores can move by a few points between runs.

| Page | Form factor | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Dashboard, signed in, 6 sample subscriptions | Desktop | 100 | 100 | 100 | 100 | 0.2 s | 0.3 s | 0 ms | 0 |
| Dashboard, signed in, 6 sample subscriptions | Mobile (simulated slow 4G, 4× CPU) | 90 | 100 | 100 | 100 | 0.7 s | 1.1 s | 430 ms | 0 |
| Sign-in page | Desktop | 100 | 100 | 100 | 100 | 0.5 s | 0.7 s | 0 ms | 0 |
| Sign-in page | Mobile (simulated slow 4G, 4× CPU) | 77 | 100 | 100 | 100 | 2.6 s | 3.5 s | 410 ms | 0 |

Files: `dashboard-desktop.report.html`, `dashboard-mobile.report.html`, `signin-desktop.report.html`, `signin-mobile.report.html` (open in a browser).

Reading the mobile results:
- Accessibility, best practices and SEO are 100 on every page.
- On mobile, performance is held back by the throttled first load of one JavaScript bundle. Lighthouse reports about 121 KiB of JavaScript and 43 KiB of CSS that the first view does not use, a 1-hour cache on the assets, and no text compression from the Node static server.
- Possible follow-ups are gzip/brotli compression on the server or the host and splitting rarely used dialogs into separate chunks. Neither is part of this PR: both change the backend or the build setup, which this UI work does not touch.

To run it again:

```bash
npm i -g lighthouse@12
# start the app as in the "E2E smoke" workflow, then:
lighthouse http://127.0.0.1:8000/ --preset=desktop --output=html --output-path=./signin-desktop
lighthouse http://127.0.0.1:8000/ --form-factor=mobile --output=html --output-path=./signin-mobile
```

The signed-in runs use a Chrome started with `--remote-debugging-port=9222` and a user-data folder that holds a session (`sts.session` in localStorage), plus `lighthouse ... --port=9222 --disable-storage-reset`.
