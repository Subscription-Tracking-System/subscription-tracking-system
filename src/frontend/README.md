# Frontend: web UI

React 18 + Vite + TypeScript. TR/EN interface, multi-currency dashboard, subscription management.
Talks to the API in `src/backend` (contract `api/openapi.yaml` v0.5.0); one function per `operationId` in `src/api/client.ts`.

```sh
npm ci
npm run dev       # http://localhost:5173, API calls are proxied to http://localhost:8000
npm test          # vitest + Testing Library
npm run build     # type check, then production build in dist/
npm run preview   # serve dist/ on http://localhost:4173 with the same proxy
```

## Structure

| Path | Purpose |
|---|---|
| `src/App.tsx` | Screens, dialogs and every API operation (create, list, edit, pause/resume/cancel, delete, dashboard) |
| `src/hooks.ts` | Loads list + dashboard summary together; refreshed after each write |
| `src/api/client.ts` | `Authorization: Bearer` and exact `Accept-Language` (`tr-TR` / `en-US`) on every call; RFC 9457 problems |
| `src/api/problemText.ts` | Problem codes the UI translates itself, so shown errors follow a language switch |
| `src/components/Dashboard.tsx` + `BudgetCard`, `CategoryChart`, `ForecastChart`, `Reminders`, `Insights` | Dashboard (features 1, 3, 4, 5, 7) |
| `src/components/CalendarView.tsx`, `SimulatorView.tsx` | Payment calendar (3) and scenario simulator (6) |
| `src/components/ServicePicker.tsx`, `src/lib/catalog.ts` | Popular services for one-click adding (8) |
| `src/components/useDialog.ts` | Modal behaviour: inert background, Tab trap, Escape, focus return (#54, #55) |
| `src/components/LangSwitch.tsx` | TR/EN switch in the header and inside the form (#53) |
| `src/i18n/*.json` | EN/TR texts (also inlined into the prototype by `prototype/build.py`) |
| `src/lib/money.ts` | `Intl.NumberFormat` money and date format, price parsing |
| `e2e/smoke_test.py` | End-to-end acceptance run against the real API in a browser |

## Environment (build time)

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_BASE` | empty | Empty = same origin (proxy in dev, or the API serves the UI). Set to the API URL when hosted separately |
| `VITE_API_TOKEN` | `test-token-user-1` | Local auth stub token (development and demo only) |
| `VITE_API_URL` | `http://localhost:8000` | Proxy target for `dev` and `preview` |

See `docs/sprint-3/mvp-integration.md` for running UI and API together and the deployment options.
