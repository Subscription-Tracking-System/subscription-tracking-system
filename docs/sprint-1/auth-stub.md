# Local authentication stub (Sprint 1)

> **Sprint 3 update:** local accounts now issue real session tokens and the stub can be switched off
> (`AUTH_TEST_TOKENS`, off by default with `NODE_ENV=production`). See `docs/sprint-3/authentication.md`.
> The test tokens below still work in development and in the automated tests.

This document defines the local Bearer-token stub referenced by `api/openapi.yaml`
and `docs/sprint-1/integration-handoff.md`. It describes planned behavior; no
server implements it yet. Real identity-provider implementation is deferred.

## Purpose

Every API operation requires `Authorization: Bearer <token>`. A real login
system is outside the first release, so a fixed list of test tokens stands in
for it. The stub lets the team test ownership rules (for example, that one
user cannot read another user's subscription) without an identity provider.

## Test identities

| Token | Verified identity (`sub`) |
| --- | --- |
| `test-token-user-1` | `user-1` |
| `test-token-user-2` | `user-2` |

Two users are required so that the "foreign resource returns 404" rule can be
tested.

## Verification rules

- The API compares the received token with the fixed list above and derives the
  identity from the matching entry. It never trusts a user ID sent in a body,
  query, or header.
- A missing, malformed, or unknown token returns `401` with code `UNAUTHORIZED`,
  `application/problem+json`, and a `WWW-Authenticate: Bearer` header.
- A valid token for `user-2` that requests a subscription owned by `user-1`
  returns the same `404` (`SUBSCRIPTION_NOT_FOUND`) as a missing subscription.
- Tokens are opaque strings in Sprint 1. The `bearerFormat: JWT` hint in the
  contract describes the future identity provider; the stub does not issue or
  sign JWTs.
- Issuer and signing: none in Sprint 1. The stub has no issuer and tokens are
  not signed; they are matched against the fixed list above. A real provider
  would introduce an issuer and a signing key later.

## Token acquisition

There is no login endpoint. Developers and testers copy a token from the table
above. Test fixtures use the same values.

## Security notes

- Tokens are public development data. No secret, signing key, or real
  credential is committed.
- The stub must be disabled in any shared or public deployment (for example by
  an environment setting chosen during implementation).
- Known limitation for the report: the first release has no real
  authentication; the stub is a documented local boundary that a real provider
  can replace without changing the API contract.
