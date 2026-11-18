# Frontend scaffold

React 18 + Vite + TypeScript. Dev server proxies `/subscriptions` and `/dashboard` to `VITE_API_URL` (default `http://localhost:8000`).

```sh
npm install
npm run dev     # http://localhost:5173
npm test        # money formatting + TR/EN key parity
npm run build
```

* `src/i18n/*.json` – shared EN/TR strings (also inlined into the prototype by `prototype/build.py`)
* `src/api/client.ts` – one function per `operationId`; sends `Authorization` and `Accept-Language`
* `src/lib/money.ts` – `Intl.NumberFormat` reference formatter
* `src/styles.css` – copied from the prototype so design and code stay identical
Env: `VITE_API_TOKEN` (default `test-token-user-1`), `VITE_API_BASE` (empty = same origin via proxy).
