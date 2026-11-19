import type { NextFunction, Request, Response } from "express";
import { unauthorized } from "./errors.js";

/**
 * Local authentication stub (docs/sprint-1/auth-stub.md).
 * Fixed opaque tokens, no issuer, no signing. Real identity provider is deferred.
 * MUST be disabled in any shared or public deployment.
 */
export const TEST_TOKENS: Readonly<Record<string, string>> = {
  "test-token-user-1": "user-1",
  "test-token-user-2": "user-2",
};

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.header("authorization") ?? "";
  const match = /^Bearer ([^\s]+)$/.exec(header);
  const sub = match ? TEST_TOKENS[match[1]!] : undefined;
  if (!sub) throw unauthorized();
  res.locals.userId = sub;
  next();
}
