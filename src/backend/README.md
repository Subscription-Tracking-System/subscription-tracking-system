# Backend scaffold

Node.js + Express + TypeScript implementation of `api/openapi.yaml` v0.4.0 (in-memory storage, local auth stub).

```sh
npm install
npm run dev        # http://localhost:8000
npm test           # vitest + supertest
npm run build      # type check
```

Layout: `src/app.ts` routes · `validation.ts` request rules · `money.ts` monthly equivalent (decimal.js, half-up, one final rounding) · `messages.ts` TR/EN problem texts · `repository.ts` storage boundary · `auth.ts` Bearer stub.
Try it: `curl -H "Authorization: Bearer test-token-user-1" "localhost:8000/dashboard/summary?baseCurrency=USD"`.
