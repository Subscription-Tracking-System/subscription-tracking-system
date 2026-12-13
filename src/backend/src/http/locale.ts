import type { NextFunction, Request, Response } from "express";
import { invalidInput } from "../errors.js";
import { LOCALES, type Locale } from "../types.js";

/**
 * Locale Resolver (architecture.md, C4 level 3; FR-11): Accept-Language must be exactly tr-TR or
 * en-US; when it is missing the locale is en-US; any other value is a 400 in English. It runs before
 * the Auth Filter (decided order, architecture.md open point 3).
 */
export function localeResolver(req: Request, res: Response, next: NextFunction) {
  res.locals.locale = "en-US";
  const header = req.header("accept-language");
  if (header !== undefined) {
    if (!(LOCALES as readonly string[]).includes(header)) throw invalidInput("locale");
    res.locals.locale = header as Locale;
  }
  next();
}

export const localeOf = (res: Response): Locale => (res.locals.locale as Locale | undefined) ?? "en-US";
export const userOf = (res: Response): string => res.locals.userId as string;
