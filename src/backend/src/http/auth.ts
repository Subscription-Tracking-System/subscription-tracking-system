import type { NextFunction, Request, Response } from "express";
import { unauthorized } from "../errors.js";

/** Auth Stub (architecture.md, class diagram): token -> user id, or undefined if unknown. */
export interface AuthStub {
  resolveUser(token: string): string | undefined;
}

/**
 * Local authentication stub (docs/sprint-1/auth-stub.md). Fixed opaque tokens, no issuer, no signing.
 * Development and course demo only: a real identity provider is out of scope for release 1
 * (NFR-SEC-04, see the known limitations in docs/sprint-3/mvp-integration.md).
 */
export const TEST_TOKENS: Readonly<Record<string, string>> = {
  "test-token-user-1": "user-1",
  "test-token-user-2": "user-2",
};

export class LocalAuthStub implements AuthStub {
  constructor(private readonly tokens: Readonly<Record<string, string>> = TEST_TOKENS) {}
  resolveUser(token: string) {
    return Object.prototype.hasOwnProperty.call(this.tokens, token) ? this.tokens[token] : undefined;
  }
}

/**
 * Auth Filter: `Authorization: Bearer <token>` is required on every API route (FR-12, NFR-SEC-01).
 * The user id comes from the token only, never from the request body.
 */
export function authFilter(stub: AuthStub) {
  return (req: Request, res: Response, next: NextFunction) => {
    const match = /^Bearer ([^\s]+)$/.exec(req.header("authorization") ?? "");
    const userId = match ? stub.resolveUser(match[1]!) : undefined;
    if (!userId) throw unauthorized();
    res.locals.userId = userId;
    next();
  };
}
