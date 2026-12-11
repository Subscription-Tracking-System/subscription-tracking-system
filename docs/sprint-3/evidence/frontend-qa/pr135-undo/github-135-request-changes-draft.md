# PR #135 · Request changes

I reproduced the Undo regression in installed Chrome on `1e15a06`, comparing it with clean develop `10d32a3`.

After cancelling or pausing an active subscription, switching the base currency from TRY to USD in the header removes Undo in **4/4 EN/TR cases**. It disappears **114.1–258.5 ms after appearing**, within the documented seven-second window. The status PATCH returns HTTP 200. No restore PATCH is sent, and the final API GET still returns `CANCELLED` or `PAUSED`.

Develop preserved Undo in **4/4** matching currency-switch cases. The no-switch controls passed **4/4 per build**. In all passing cases Undo was available at about 5.5 seconds, its PATCH returned HTTP 200, and the API confirmed `ACTIVE`.

Please preserve the existing Undo action and its original countdown when showing the currency notice. Add a regression check for changing the base currency while Undo is active after cancel or pause.

[EN before switch](1e15a06/en-US-cancelled-switch-before.png) · [EN after switch](1e15a06/en-US-cancelled-switch-after-switch.png) · [TR after switch](1e15a06/tr-TR-paused-switch-after-switch.png) · [Develop timing and API](10d32a3/results.json) · [Candidate timing and API](1e15a06/results.json)
