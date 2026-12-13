# User-flow diagrams (Sprint 2)

Sources are Mermaid (`.mmd`, editable and diff-able in Git); `.svg` and `.png` are rendered from them.
Render again with: `npx @mermaid-js/mermaid-cli -i docs/user-flows/02-add-subscription.mmd -o docs/user-flows/02-add-subscription.svg`.

| File | Story | API operations | Covers |
|---|---|---|---|
| `00-screen-map` | all | – | Screens S1–S8 and navigation |
| `01-language-switch` | US-01 | – (header only) | Saved vs default language, no-reload switch, localized errors |
| `02-add-subscription` | US-02 | `createSubscription`, `getDashboardSummary`, `listSubscriptions` | Client validation, 201, 400, 409, 401, network |
| `03-dashboard-and-base-currency` | US-03, US-06 | `getDashboardSummary`, `listSubscriptions` | Total + count, empty state, base-currency change, language ≠ conversion |
| `04-edit-and-status` | US-05 | `updateSubscription` | PATCH with changed fields only, pause/resume/cancel, 400/404/409 |
| `05-delete-subscription` | US-05 | `deleteSubscription`, `updateSubscription` | Confirmation, "mark cancelled instead", 204/404 |
| `06-error-handling` | all | all | One policy for 400/401/404/409/network and the fallback message |

Legend: green = start/end, blue = user/UI step, orange = decision, violet = API call, red = error path.

Every API arrow uses an `operationId` from `api/openapi.yaml` v0.4.0, and every error code is one defined by the contract, so QA can derive test cases (success, 400, 404, 409) directly from the diagrams.
