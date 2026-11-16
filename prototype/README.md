# Interactive UI prototype (Sprint 2)

Clickable, bilingual (TR/EN) prototype of the first release (US-01 … US-06).
Open `index.html` in any browser – no server, no install.

* Language switch (TR/EN) – saved in `localStorage`, no reload (US-01)
* Base currency selector TRY/USD/EUR (US-06)
* Dashboard: monthly total + active count (US-03)
* Add (US-02), edit / pause / resume / mark cancelled / delete (US-05)
* Error states: 400 (inline), 409 duplicate name, 401, network
* "Prototype controls" (bottom-left): simulate 401 / network error, load long-text stress data (US-04), empty state

The mock API inside the page follows `api/openapi.yaml` v0.4.0 and the fixture
`api/examples/monthly-summary.json`, so TRY 899.50 / USD 17.99 / EUR 16.06 can be reproduced.

## Deep links (for demos / screenshots)

`index.html?lang=tr#dashboard` – also `#subscriptions`, `#paused`, `#add`, `#add-errors`,
`#add-duplicate`, `#edit`, `#delete`, `#empty`, `#401`, `#network`, `#stress`.
Add `&controls=0` to hide the prototype controls.

## Files

| Path | Purpose |
|---|---|
| `index.html` | Self-contained prototype (generated) |
| `index.template.html` + `build.py` | Source; `python build.py` inlines `frontend/src/i18n/*.json` |
| `design-tokens.json` | Colours, type, radius, breakpoints for Figma Variables and the code |
| `screens/{en,tr}/{desktop,tablet,mobile}/*.png` | Exported frames (1366×768, 768×1024, 390×844) |

## Getting this into Figma

The frames in `screens/` and the tokens are ready for Figma:

1. Create a Figma file "Subscription Tracking System – Sprint 2" with pages `EN` and `TR`.
2. Drag the PNG frames in (or use the *html.to.design* plugin on `index.html?controls=0#dashboard`
   to get editable layers).
3. Import `design-tokens.json` with *Tokens Studio* / *Variables Import* for colours and radii.
4. Wire prototype links (the arrows in `docs/user-flows/00-screen-map`) and share the view link in the Sprint 2 report.

The viewports match the US-04 test plan (`docs/us-04-ui-layout-test-plan.md`), so the same frames can serve as QA evidence.
