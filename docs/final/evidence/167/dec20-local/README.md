# Environment-specific QA · 20 December 2026

Candidate `98093f347c820b0c231f297715200a120cc7fc19` · DRAFT / HOLD

| Environment | Evidence | Acceptance boundary |
|---|---|---|
| Local Windows | [Reset through captured SMTP](smtp.json) PASS | Browser and application flow only. Synthetic account, temporary SQLite and in-memory SMTP on loopback. |
| Local Android via USB | NOT VERIFIED | A Chrome localhost check is supplemental. It does not establish HTTPS deployment or physical delivery until actually performed. |
| Isolated HTTPS staging | NOT VERIFIED | [Mona confirmed feasibility](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/167#issuecomment-7887945260). Deployment permission, matching assets, test window and release-owner acceptance of staging evidence have not been recorded. |
| Production | NOT VERIFIED for this candidate | The public Render page returned 200 with index-B_S0ix1M.js and index-CdQKG90o.css. [Candidate files](../dec20/assets.json) differ. No live reset or notification attempted. |

## Local password reset

Run the existing production build on 127.0.0.1 with a fresh SQLite file, isolated session secret, test tokens off and reminder scheduler disabled. Point SMTP_URL to an in-memory SMTP receiver on the same computer and APP_URL to the local browser origin. Use a synthetic account. In Chromium request reset through the sign-in form, verify the recipient and origin in the captured message, follow the link, submit and confirm a new password, then sign in on a fresh browser context. The dashboard opened after both submissions. The temporary database and receiver were discarded. The token, address and passwords are excluded from evidence.

The 202 response alone cannot demonstrate delivery. This check exercised the actual SMTP path to a local receiver. External provider delivery, public DNS, TLS, spam filtering and the [final deployed reset requirement](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/192#issuecomment-7885232492) remain unverified.

## Acceptance updates

Develop advanced to 8c9a3dd through #180 and #196. The diff from 98093f3 contains only the integration and backend reports. The application and workflows are unchanged. Test evidence stays attributed to 98093f3.

[163 owner confirmation](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/163#issuecomment-7888102367) records all four issue-specific criteria met. Furkan asked Meriç to handle #163 closure because of its two boards. [PO confirmation](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/163#issuecomment-7888524344) keeps release gates separate.

[Furkan’s focus-order decision](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/193#issuecomment-7888081202) confirms the logical order for #193. [Keyboard and dialog results](../dec20-review/header.csv) remain applicable. #193 closed after [PO acceptance](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/193#issuecomment-7888523855) of two documented non-blocking behaviors. Bottom navigation receives focus before the header on phones. Settings is in the logo row visually but follows Notifications in keyboard order. Neither is new to #194.

The [PO follow-up](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/184#pullrequestreview-6430649903) is a comment. All 152 axe observations remain category C. Narrator is PARTIAL / NOT VERIFIED without independent retest or explicit release-owner waiver. SonarCloud returned NONE. No release authorization is inferred.
