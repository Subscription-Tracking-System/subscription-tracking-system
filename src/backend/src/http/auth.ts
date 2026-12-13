import type { NextFunction, Request, Response } from "express";
import type { TokenService } from "../auth/tokens.js";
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
 * Release 1 authentication: session tokens of local accounts, plus the Sprint 1 test tokens while they
 * are enabled. docs/sprint-1/auth-stub.md requires the test tokens to be off on a shared or public
 * deployment: AUTH_TEST_TOKENS=off (default off when NODE_ENV=production), see config.ts.
 */
export class TokenAuth implements AuthStub {
  private readonly stub = new LocalAuthStub();
  constructor(
    private readonly tokens: TokenService,
    private readonly testTokens: boolean,
    /**
     * The account a session token belongs to: undefined when it no longer exists (for example after the
     * database was lost or reset), so the token is rejected and the app shows the sign-in screen again
     * instead of an empty workspace. passwordChangedAt: tokens issued before a password reset are rejected.
     */
    private readonly account: (userId: string) => { passwordChangedAt?: string } | undefined = () => ({}),
  ) {}
  resolveUser(token: string) {
    const test = this.testTokens ? this.stub.resolveUser(token) : undefined;
    if (test) return test;
    const c = this.tokens.claims(token);
    if (!c) return undefined;
    const account = this.account(c.sub);
    if (!account) return undefined;
    const changed = account.passwordChangedAt;
    if (changed && c.iat < Math.floor(Date.parse(changed) / 1000)) return undefined;
    return c.sub;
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
