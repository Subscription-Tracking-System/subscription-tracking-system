# Develop 07e5d12f8029242cc1de39c4efc219cd8ac14fad

## Integrated verification

#173 (287576d), #174 (e8bc1a9), #175 (cb793e9), #176 (71bfd83), #186 (ef1d2e9), #185 (da23ad5), #189 (4e5f7c1) and #178 (07e5d12) merged. Develop E2E runs 97 and 105 passed. See [check links](ci.json). The smoke source matches 102548c. Both saves wait for dialog dismissal. All three budget assertions passed. The prior latency and rejection controls remain historical.

A detached worktree used Node 22.17.0, fresh npm ci in both packages, backend npm run build, frontend npm run test:coverage -- --no-file-parallelism --testTimeout=30000 and npm run build. Chromium 160.0.8195.19 ran against local production assets with fresh SQLite per stage. See [smoke](smoke.txt), [browser](browser.txt) and [coverage](coverage.json). The finalkit mode denotes a pinned run only.

## #160 investigation

S4-D155, D156, D182 and D183 passed in EN/TR, including partial retry, form validation and persistence. For D160 the draft assumes tab B wins. Tab A can also deliver following a shared session change. Count every request across both tabs before testing retry. With one A request held and another accepted, set a second synthetic account in B with one due subscription. Expect one request for that new tag. Both tabs submitted it in 8/10 [trials](check160.txt). Two completed recovery. In [instrumented trials](trace160.txt) 5/5 simultaneous same-account controls delivered once and 2/3 account switches duplicated. For SUB-8101 the first lock ended with a saved mark and the second holder read a map without that mark. Investigate storage visibility under Web Locks. Session injection and showNotification interception limit this finding to browser requests. Actual OS delivery and underlying cause remain unverified.

## Accessibility and deployment

[48 axe 4.11.1 scans](scans.json) cover Reminders success and Quick Start partial save, EN/TR, 393/768/1366 CSS px, light/dark, glass/solid. Zero violations. All 152 incomplete color-contrast observations matched the historical selector/view pairs. [Geometry](geometry.json) was visible before and after scrolling. [Separate samples](samples.csv) compare computed foreground to backgrounds under changed glyph pixels with text hidden. Minima were 4.7684:1 Reminders and 7.6837:1 Quick Start. The 14 and 4 incomplete success observations respectively remain inconclusive. Review every remaining selector against its rendered background, record manual decisions and rationale per view, and rerun affected states after fixes. Geometry and pixel sampling do not turn axe incompletes into passes. Other screens, screen readers and physical devices were outside this matrix.

Render health succeeded but JS, CSS and worker hashes differ from the local build. Require active Render SHA, deploy ID and UTC time, asset reconciliation and physical Android evidence or an approved limitation. No release authorization.

## Separate #188 review

15d86a228f67de10586e22d4a31aa6255331fee3 is outside this candidate. Production build, 52 refresh tests, three plural tests and bilingual browser checks passed. Browser checks used the PR frontend with the integrated local backend. Two selected rows, one failed POST, singular retry, correct toast and no resubmission of the successful row. No blocking finding on #187. Keep this test separate until included in release scope.

[Screenshot of the trial 1 request log](request-trace.png) renders the two tab lists from check160.txt. No physical banner capture was taken.

## Desktop follow-up

Automated Chromium keyboard checks in EN/TR reached the notification trigger on Tab 8, opened the named Reminders or Hat?rlatmalar dialog with Enter, retained focus during 14 forward and 14 reverse steps per viewport, and returned focus to the trigger on Escape. The [run log](desktop.txt) includes accessibility-tree names and horizontal overflow for the document then dialog. 1280?900 and 640?450 showed no overflow. At 320?225 the document exceeded the viewport by 37 CSS px in both locales, with no internal dialog overflow. Investigate reflow. Reduced viewports approximate zoom. Manual keyboard and spoken screen-reader output remain unverified.

[Native Chrome 159 zoom](chrome.txt) used automated headless profiles with default zoom set to 100%, 200% and 400%. Each row lists locale, zoom factor, then inner width, inner height, device pixel ratio, document width, dialog client and scroll widths and overflowing elements. EN/TR showed no horizontal overflow at 100% or 200%. At 400% the document width reached 357 CSS px in a 315 px viewport. An icon button extended past the viewport. The dialog itself remained 282 px wide without internal horizontal overflow. Investigate the page controls separately. Accessibility-tree names do not establish spoken announcements.

[Regression commands](../../../regression-drafts/README.md) · [Android checklist](android.md) · [Blank device record](android.csv)
