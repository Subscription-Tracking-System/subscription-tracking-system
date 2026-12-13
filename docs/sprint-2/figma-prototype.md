# Figma prototype (Sprint 2)

Owner: Furkan Uğurlu · Reviewers: Ece Koçak (UI/API fit), Pelin / Baran (US-04 viewports)

**Figma file:** <!-- FIGMA_LINK -->[Subscription Tracking System – Sprint 2 prototype](https://www.figma.com/design/Oc6ndiEg7g6wfcoTY17YiO/Subscription-Tracking-System---Sprint-2-Prototype?node-id=0-1)<!-- /FIGMA_LINK -->

The Figma file is generated from the clickable HTML prototype (`prototype/index.html`), so the frames, the
flows and the code scaffold show the same screens. Present mode (▶) starts on the dashboard of the chosen language and viewport.

## Structure

One page, **Prototype**, with six sections – one per language and viewport:

| Section | Viewport | Frames |
|---|---|---|
| `EN · desktop`, `TR · desktop` | 1366 × 768 | 12 each |
| `EN · tablet`, `TR · tablet` | 768 × 1024 | 12 each |
| `EN · mobile`, `TR · mobile` | 390 × 844 | 12 each |

Every section contains the same 12 states, so each error and edge case can be reviewed at every US-04 viewport:

| Frame | Story | What it shows |
|---|---|---|
| `dashboard` | US-03, US-06 | Monthly total in the base currency, active / paused / cancelled counts, upcoming renewals |
| `subscriptions` | US-05 | List with status chips and row actions |
| `paused` | US-05 | Status filter *Paused*, resume action |
| `add` | US-02 | Empty add form |
| `add-errors` | US-02 | 400 validation: missing name, negative price, missing date (inline messages) |
| `add-duplicate` | US-02 | 409 `DUPLICATE_SUBSCRIPTION` under the name field (`" netflix "` vs `Netflix`) |
| `edit` | US-05 | Edit form with status |
| `delete` | US-05 | Permanent delete confirmation with the *mark as cancelled* alternative |
| `empty` | US-03 | First-use state without subscriptions |
| `401` | auth stub | Session banner (`UNAUTHORIZED`) with retry / dismiss |
| `network` | – | Connection banner with retry / dismiss |
| `stress` | US-04 | Long Turkish and English names, large amounts – no overflow |

Frame names follow `<LANG> / <viewport> / <state>`, e.g. `TR / mobile / add-duplicate`.

## Interactions

Every button that navigates in the HTML prototype is a clickable area in Figma (468 in total):

* header tabs → *dashboard* / *subscriptions*; **TR / EN** → the same state in the other language
* *Add subscription* → `add`; *Save* on an empty form → `add-errors`; *Save* / *Cancel* in a form → `subscriptions`
* *Edit* → `edit`, *Delete* → `delete`, *Pause* / chip *Paused* → `paused`, *Resume* / chip *All* → `subscriptions`
* *Retry* / *Dismiss* on the `401` and `network` banners → `dashboard`

The flows match `docs/user-flows/00-screen-map` … `06-error-handling`.

## Regenerating the file

1. `python prototype/tests/prototype_check.py` – re-renders `prototype/screens/` (72 frames) and `prototype/figma/hotspots.json`.
2. `python prototype/figma/build_plugin.py` – embeds the clickable areas into the plugin.
3. Figma desktop app → *Plugins → Development → Import plugin from manifest…* → `prototype/figma/plugin/manifest.json`.
4. In a new design file run *STS Prototype Importer* and choose the `prototype/screens` folder.
5. *Share → Copy link* (anyone with the link can view) and update the link above.

Design tokens (`prototype/design-tokens.json`) can be imported as Figma Variables with *Tokens Studio* or *Variables Import*.
