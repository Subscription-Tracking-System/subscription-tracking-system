# Consultation notes for Ece – how the UI connects to the API

Prepared by Furkan for the Sprint 2 UI/API alignment. Nothing below changes `openapi.yaml`; each item is a **proposal or question** for the architect.
Please answer inline (✔ accept / ✎ change / ✖ reject). The scaffold already follows the "proposal" column so rework is small.

**Status (18 Nov 2026):** answered by Ece in her architect review on PR #39 – the decisions are recorded in section F. Open: Q4 and Q5 (Berrin Şule, SRS).

## A. Decisions needed before Sprint 3 coding

| # | Question | Why it matters | My proposal |
|---|---|---|---|
| Q1 | `renewalDate` is `date-time`, but the UI collects a **day**. What is the rule? | Time-zone shifts can move a renewal to another day. | Keep `date-time`; UI sends `T00:00:00Z` and displays the UTC day. Alternative: change to `format: date`. |
| Q2 | Implementation stack is still open (README: "deliberately left open"). | I scaffolded to avoid blocking Sprint 3. | Frontend React + Vite + TypeScript; backend Node.js + Express + TypeScript, in-memory repository behind an interface (DB later). Both run in Docker for the final submission. Replace if you prefer another stack – the contract and tests are stack-independent. |
| Q3 | How do UI and API meet in dev/prod (CORS vs same origin)? | Browser blocks cross-origin calls without CORS. | Dev: Vite proxy (`/subscriptions`, `/dashboard`). Docker: reverse proxy or API serving the built UI. Needs Mona's input for compose. |
| Q4 | Duplicate-name normalisation for Turkish letters (`İ/ı`). | `"İstanbul"` vs `"istanbul"` may or may not collide. | Use Unicode case-folding (locale-independent) and document it; contract currently says only "trim + ignore case". Berrin owns the rule. |
| Q5 | Allowed status transitions. | UI offers *Resume* on CANCELLED. | Any → any is allowed in release 1. If CANCELLED must be final, the UI hides *Resume* there. |
| Q6 | Which of the two `openapi.yaml` copies is authoritative? | The main checkout holds a 17 644-byte file, the `feature/26-currency-format-docs` worktree v0.4.0 (18 104 bytes). I used v0.4.0. | Merge v0.4.0 first; I re-run the scaffold's contract test against whatever lands in `develop`. |

## B. Contract gaps that affect the UI (suggested additions)

| # | Gap | Effect on UI | Suggestion |
|---|---|---|---|
| G1 | `Problem` has no per-field errors | A 400 can only be shown as one message above the form. | Optional `errors: [{ field, code }]` extension, or keep client-side validation as the field-level source. |
| G2 | Summary does not return the rate set id | The "mock rates (sprint-1-fixed-v2)" hint is hard-coded text. | Optional `rateSetId` in `DashboardSummary`. |
| G3 | `Problem.status` enum has no 500 | Backend scaffold returns a 500 problem for unexpected errors. | Add 500 (`INTERNAL_ERROR`) to the enum and a default response. |
| G4 | No `maximum` / decimal places on `price` | A price of 1e308 or 15.999 is valid today. | `maximum` (e.g. 1 000 000 000) and `multipleOf: 0.01`; UI will mirror the rule. |
| G5 | List order and size unspecified | UI sorts renewals client-side; no pagination planned. | State "creation order, no pagination in release 1". |
| G6 | `GET/PATCH/DELETE` list a 400 but nothing can trigger it | Dead branch in tests. | Remove or describe the trigger (empty/oversized id). |
| G7 | Order of checks when both the token and `Accept-Language` are bad | Determines the language and status of the error. | Proposal (implemented): validate `Accept-Language` first (400, English), then the token (401). |
| G8 | Browsers send `Accept-Language: en-US,en;q=0.9` | Only exact `tr-TR`/`en-US` are accepted, so the UI always sets the header itself. | Fine for release 1; note it in the report as a known limitation. |

## C. What I need from Ece in return

* Confirmation of the **ownership of the stack decision** (Q2) – it affects the C4/UML deliverable.
* A review of `docs/sprint-2/ui-api-integration-map.md` (sections 1–4).
* Your preferred error-code list for client-side messages (current: `INVALID_INPUT`, `INVALID_CURRENCY`, `UNAUTHORIZED`, `SUBSCRIPTION_NOT_FOUND`, `DUPLICATE_SUBSCRIPTION`).

## D. Short message to send (Turkish)

> Selam Ece, Sprint 2 için UI ↔ API bağlantısını çıkardım. `docs/sprint-2/ui-api-integration-map.md` ekran → operationId eşlemesini, `docs/sprint-2/ece-consultation.md` ise sana soracaklarımı içeriyor (Q1–Q6 karar, G1–G8 sözleşme boşluğu). En kritikleri: `renewalDate` için date mi date-time mı, teknoloji yığını onayı (ben React+Vite+TS ve Node/Express/TS ile iskelet kurdum, istersen değiştiririz) ve CORS/proxy kararı. Müsait olduğunda 20 dakikalık bir bakış atabilir misin? Cevapları dokümanın içine ✔/✎/✖ ile yazman yeterli.

## E. Message in English

> Hi Ece, for Sprint 2 I mapped how each UI screen calls the API (`docs/sprint-2/ui-api-integration-map.md`) and listed my questions in `docs/sprint-2/ece-consultation.md` (Q1–Q6 decisions, G1–G8 contract gaps). The three that block Sprint 3 most: date vs date-time for `renewalDate`, confirming the tech stack (I scaffolded React + Vite + TS and Node/Express/TS – easy to swap), and the CORS/proxy approach. Could you review when you have ~20 minutes? Inline ✔/✎/✖ answers are enough.

## F. Decisions (Ece's architect review on PR #39, 18 Nov 2026)

| # | Decision | Owner / follow-up |
|---|---|---|
| Q1 | ✔ Keep `renewalDate` as `date-time`; the UI sends `T00:00:00Z` and shows the UTC day. Switching to `date` would be a breaking change. | Implemented in the scaffold |
| Q2 | ✔ Stack accepted: React + Vite + TypeScript, Node.js + Express + TypeScript, in-memory repository behind an interface. Hosting and the persistent database are decided with Mona in Sprint 3. | Mona (#44) |
| Q3 | ✔ Vite proxy in development; for Docker, reverse proxy vs API serving the built UI. | Mona (#44) |
| Q4 | Open. Standard Unicode case folding does not make "İstanbul" and "istanbul" collide; must be covered by a test. | Berrin Şule (SRS); test added in PR #40 |
| Q5 | In release 1 any status may change to any other status. | Berrin Şule to confirm; test added in PR #40 |
| Q6 | The v0.4.0 contract must be the one in `develop`. | Confirmed: `develop` holds v0.4.0 |
| G1, G2 | Not now. | – |
| G3, G4 | Reasonable, not in Sprint 2. | Separate contract issue |
| G5 | Document "creation order, no pagination in release 1". | Integration map, section 6 |
| G6 | An unsupported `Accept-Language` returns 400 on every endpoint, so the 400 branch is reachable. | No change |
| G7 | ✔ Check `Accept-Language` first (400, English), then the token (401, localized); `architecture.md` updated in PR #43. | Implemented in the scaffold |
| G8 | Known limitation, to be stated in the Sprint 2 report. | Integration map, section 6 |
| Error codes | Proposal: `INVALID_CURRENCY` for an unsupported `baseCurrency`; `INVALID_INPUT` for an unsupported `Accept-Language` and for an unknown status filter. Add to a later contract version. | Separate contract issue |

