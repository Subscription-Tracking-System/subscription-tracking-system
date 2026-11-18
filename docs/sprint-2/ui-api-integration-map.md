# UI ↔ API integration map (Sprint 2)

Owner: Furkan Uğurlu (Implementation and Integration Engineer) · Reviewer: Ece Koçak (architect)
Contract: `api/openapi.yaml` v0.4.0 · Related: `docs/sprint-1/integration-handoff.md`, `docs/sprint-1/auth-stub.md`
Status: **draft for review**. This document describes planned UI behaviour; every row is implemented in the Sprint 2 scaffold (`src/frontend/`, `src/backend/`) or the clickable prototype (`prototype/`).
Figma prototype: <!-- FIGMA_LINK -->[Subscription Tracking System – Sprint 2 prototype](https://www.figma.com/design/Oc6ndiEg7g6wfcoTY17YiO/Subscription-Tracking-System---Sprint-2-Prototype?node-id=0-1)<!-- /FIGMA_LINK --> · frame list and interactions: `docs/sprint-2/figma-prototype.md`.
Every screen and error state below has a frame for EN and TR at 1366×768, 768×1024 and 390×844 (`prototype/screens/<lang>/<viewport>/<state>.png`).

## 1. Conventions every request follows

| Concern | UI behaviour | Source |
|---|---|---|
| Authentication | Send `Authorization: Bearer <token>`. No login screen in release 1; the dev token comes from `VITE_API_TOKEN` (default `test-token-user-1`). | auth-stub.md |
| Ownership | The UI never sends a user ID. | contract |
| Language | UI language (`tr-TR` / `en-US`) is stored in `localStorage` key `sts.lang` and sent as `Accept-Language` on **every** call. Omitted = `en-US`. | US-01 |
| Base currency | Stored in `localStorage` key `sts.base` (default `TRY`) and sent as `?baseCurrency=` to the summary only. UI language and base currency are independent. | US-06 |
| Amounts | API returns numbers. UI formats with `Intl.NumberFormat(uiLocale, {style:"currency", currency})`; subscription rows use the **original** currency, the dashboard uses the response's `baseCurrency`. Language switch only re-formats; it never converts. | handoff |
| Dates | Sent as `YYYY-MM-DDT00:00:00Z`; shown as the **UTC** calendar day so the day never shifts per time zone (see question Q1). | – |
| Errors | `application/problem+json`; UI shows `detail` as returned (already localized) and keys behaviour on the stable `code`. | contract |
| Refresh rule | After every successful POST / PATCH / DELETE the UI refetches `GET /subscriptions` **and** `GET /dashboard/summary`. | handoff |

## 2. Screen → operation map

| Story | Screen / action | operationId | Request | Success → UI | Error → UI |
|---|---|---|---|---|---|
| US-03, US-06 | S1 Dashboard load, base-currency change | `getDashboardSummary` | `GET /dashboard/summary?baseCurrency=TRY\|USD\|EUR` | Hero amount = `totalMonthlyExpense` formatted in `baseCurrency`; tile = `activeSubscriptionsCount` | 400 `INVALID_CURRENCY` → reset base to TRY + notice; 401 → session banner; network → retry banner (keeps last values) |
| US-05 | S2 List load, status chips | `listSubscriptions` | `GET /subscriptions[?status=…]` | Cards; `[]` → empty state S7 | 400 (unknown status) → generic banner (cannot occur from the UI); 401 → banner |
| US-02 | S3 Add form submit | `createSubscription` | `POST /subscriptions` body `{name, price:number, currency, billingCycle, renewalDate}` | 201: close form, toast, refetch list + summary | 400 `INVALID_INPUT`/`INVALID_CURRENCY` → form-level message (values kept); **409** `DUPLICATE_SUBSCRIPTION` → error under the name field; 401 → banner; network → form-level retry message |
| US-05 | S4 Edit form submit | `updateSubscription` | `PATCH /subscriptions/{id}` with **only changed fields** (≥1) | 200: update row, toast, refetch summary | 400 → form message; 404 → "no longer exists" banner + refetch; 409 (rename) → name-field error |
| US-05 | S5 Pause / Resume / Mark as cancelled | `updateSubscription` | `PATCH` body `{status}` | 200: row badge changes, summary refetched (only ACTIVE counts) | 404 → banner + refetch |
| US-05 | S6 Delete confirm | `deleteSubscription` | `DELETE /subscriptions/{id}` | 204 (no body): remove row, toast, refetch summary | 404 → treat as already deleted, refetch; 401/network → banner |
| US-05 | Detail view (not a separate screen in release 1) | `getSubscription` | – | The list already contains every field, so the UI does not call it. Kept for the edit form refresh if needed. | – |
| US-01 | Header TR/EN switch | – (client only) | – | Re-render without reload, save to `localStorage`, set `<html lang>`; next requests carry the new `Accept-Language` | – |

## 3. Field mapping (form ↔ `NewSubscription` / `UpdateSubscription`)

| Form field | Type in UI | API field | Client check (before request) | API rule |
|---|---|---|---|---|
| Service name | text | `name` | not blank | nonblank; unique per user, compared trimmed + case-insensitive → 409 |
| Price | decimal text (`,` or `.`) | `price` (number) | number ≥ 0 | `minimum: 0`; JSON number, never a formatted string |
| Currency | select TRY/USD/EUR | `currency` | – | enum; other → 400 `INVALID_CURRENCY` |
| Billing cycle | select | `billingCycle` | – | `MONTHLY` \| `YEARLY` |
| Next renewal date | `<input type=date>` | `renewalDate` (`date-time`) | required | RFC 3339 date-time with offset |
| Status (edit only) | select | `status` | – | `ACTIVE` \| `PAUSED` \| `CANCELLED` |

Unknown fields are rejected by the API (`additionalProperties: false`), so the UI must never send `id`, `status` on create, or a user ID.

## 4. State handling rules

1. **Single source of truth is the API.** The total is never computed in the UI; the prototype's in-page calculation only mimics the API for demos.
2. **No optimistic totals.** Wait for the write, then refetch.
3. **Form values survive errors** (400/409/network) so the user never retypes.
4. **401** is a banner, not a redirect, because release 1 has no login screen.
5. **Language change while a form is open** re-labels the form but keeps typed values; already shown API errors stay in the language they were requested in until the next request.

## 5. Test hooks for QA (Pelin, Baran)

`data-testid` values: `total`, `active-count`, `sub-<id>`. Viewports for US-04: 1366×768, 768×1024, 390×844. Stress data (long TR/EN names, 200-character unbroken string, `İstanbul ışık şeker yağmur` under `lang="tr"` uppercase) is available in the prototype at `#stress` and in `prototype/screens/*/*/stress.png`.

## 6. Ordering, error codes and known limitations (agreed with Ece on PR #39)

* **List order:** `GET /subscriptions` returns the caller's subscriptions in creation order. There is no pagination in release 1; the UI sorts upcoming renewals itself (G5).
* **Error codes used by the UI:** `INVALID_CURRENCY` for an unsupported `baseCurrency`; `INVALID_INPUT` for invalid bodies, an unsupported `Accept-Language` and an unknown status filter; `UNAUTHORIZED`, `SUBSCRIPTION_NOT_FOUND`, `DUPLICATE_SUBSCRIPTION`. The contract lists codes only as examples; fixing them in the contract is tracked separately.
* **Known limitation (G8):** only the exact values `tr-TR` and `en-US` are accepted in `Accept-Language`. A browser default such as `en-US,en;q=0.9` is rejected, so the UI always sets the header itself.
* **Open rules (Berrin Şule, SRS):** Turkish letters in the duplicate-name check (Q4) and status transitions (Q5, currently any → any). Both are covered by backend tests so a rule change is visible.

