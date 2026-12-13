import type { NextFunction, Request, Response } from "express";
import { ApiError, invalidInput } from "../errors.js";
import { detail, title } from "../messages.js";
import { localeOf } from "./locale.js";

/** Unknown routes behind the Auth Filter. */
export const routeNotFound = (_req: Request, _res: Response, next: NextFunction) => next(new ApiError(404, "NOT_FOUND", "route"));

/**
 * Problem Mapper (architecture.md, C4 level 3): RFC 9457 application/problem+json with a stable
 * `code` and a title/detail localized by Accept-Language (FR-11). Unexpected errors become a 500
 * without stack traces, class names or paths in the response (NFR-SEC-03, NFR-REL-04).
 */
export function problemMapper(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  let api: ApiError;
  if (err instanceof ApiError) api = err;
  else if (isJsonSyntaxError(err)) api = invalidInput("json");
  else if (isTooLarge(err)) api = invalidInput("body");
  else {
    console.error(err);
    api = new ApiError(500, "INTERNAL_ERROR", "internal");
  }
  const locale = localeOf(res);
  if (api.code === "UNAUTHORIZED") res.setHeader("WWW-Authenticate", "Bearer");
  res
    .status(api.status)
    .set("Content-Language", locale)
    .type("application/problem+json")
    .json({ type: "about:blank", title: title(locale, api.code), status: api.status, code: api.code, detail: detail(locale, api.detailKey) });
}

const isJsonSyntaxError = (e: unknown) => e instanceof SyntaxError && "body" in (e as object);
const isTooLarge = (e: unknown) => typeof e === "object" && e !== null && (e as { type?: string }).type === "entity.too.large";
