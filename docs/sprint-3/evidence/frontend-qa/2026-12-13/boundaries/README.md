# December 2026 trial and forecast boundaries

Tested develop **fe3e0c60eaa99c639906c40ffd0eb9405f88b84a** in Chrome 158.0.8127.108 with a local production build, temporary SQLite, isolated synthetic accounts and SMTP and scheduling disabled. Browser and server clocks were fixed at noon UTC on 13 December 2026. The additional seven-day Dashboard checks used 23 December. Creation used the English form. Saved values, Dashboard and Calendar were checked in EN and TR.

[Original MVP observations](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/e947290/docs/sprint-3/MVP-Validation-Report.md) · [SRS v0.6 US-08–10](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/e947290/docs/sprint-3/SRS.md) · [OpenAPI forecast](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/fe3e0c6/api/openapi.yaml#L522-L535) · [#67](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/67#issuecomment-7671244638) · [#75](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/75#issuecomment-7671244980) · [#68](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/68#issuecomment-7671245283)

## Trial dates and billing — PASS within the tested scope

For a monthly TRY 120 renewal on 25 December, payments strictly before trial end are free. Each POST returned 201. The saved list matched the list after reload. The JSON files combine create requests and responses, the persisted records, summary, forecast and selected browser observations. The additional Dashboard screenshots show the trial ending and payment separately when each falls in the next seven days.

| Trial end | First paid date expected and observed | 12-month total | Evidence |
|---|---|---|---|
| 24 Dec | 25 Dec 2026 | TRY 1,440 | [A24](A24.json) |
| 25 Dec | 25 Dec 2026 | TRY 1,440 | [A25](A25.json) |
| 31 Dec | 25 Jan 2027 | TRY 1,320 | [A31](A31.json) |

The A31 card still showed the stored renewal on 25 December. It does not satisfy the later [v0.7 first-charge display rule](https://github.com/Subscription-Tracking-System/subscription-tracking-system/blob/a9b27e2/docs/sprint-3/SRS.md). [PR 150](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/150) was not tested here. See [issue 102](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/102) and [PR 114](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/114#issuecomment-7477027580) for existing cancellation evidence.

## Forecast and Calendar

[Annual records and API comparison](B.json). The December 2026–November 2027 table matched the API in both languages. Eleven zero months followed by TRY 120 on 30 November. The 14-month query also included TRY 240 on 1 December, TRY 360 on 13 December and TRY 480 on 1 January 2028. Total TRY 1,200. Normalized monthly summary TRY 100.

Forecast PASS. Calendar visible period PASS. November displayed the payment and back navigation returned to October. Forward navigation stopped in November. REQUIREMENT CLARIFICATION NEEDED for the UI horizon. Support for 24 API months alone does not define the UI limit.

## Selected captures

- [A24-en-cal-0](A24-en-cal-0.png)
- [A24-en-edit](A24-en-edit.png)
- [A25-tr-cal-0](A25-tr-cal-0.png)
- [A25-tr-edit](A25-tr-edit.png)
- [A31-en-cal-0](A31-en-cal-0.png)
- [A31-en-edit](A31-en-edit.png)
- [A31-en-list](A31-en-list.png)
- [A31-tr-cal-1](A31-tr-cal-1.png)
- [A31-tr-edit](A31-tr-edit.png)
- [A31-tr-list](A31-tr-list.png)
- [B-en-back](B-en-back.png)
- [B-en-cal-11](B-en-cal-11.png)
- [B-en-dash](B-en-dash.png)
- [B-tr-cal-11](B-tr-cal-11.png)
- [B-tr-dash](B-tr-dash.png)
- [near-A24-en-dash](near-A24-en-dash.png)
- [near-A25-tr-dash](near-A25-tr-dash.png)
- [near-A31-en-dash](near-A31-en-dash.png)
