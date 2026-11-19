import express, { type NextFunction, type Request, type Response } from "express";
import { authenticate } from "./auth.js";
import { ApiError, duplicate, invalidCurrency, invalidInput, notFound } from "./errors.js";
import { detail, title, type ErrorCode } from "./messages.js";
import { summarize } from "./money.js";
import { InMemorySubscriptionRepository, type SubscriptionRepository } from "./repository.js";
import { CURRENCIES, LOCALES, STATUSES, type Currency, type Locale, type SubscriptionStatus } from "./types.js";
import { parseNewSubscription, parseStatus, parseUpdate } from "./validation.js";

type Locals = { userId: string; locale: Locale };
const locals = (res: Response) => res.locals as Locals;

export function createApp(repo: SubscriptionRepository = new InMemorySubscriptionRepository()) {
  const app = express();
  app.disable("x-powered-by");
  // 1) Locale: Accept-Language supports exactly tr-TR / en-US; omitted = en-US; anything else = 400 (English).
  app.use((req, res, next) => {
    res.locals.locale = "en-US";
    const header = req.header("accept-language");
    if (header !== undefined) {
      if (!(LOCALES as readonly string[]).includes(header)) throw invalidInput("locale");
      res.locals.locale = header as Locale;
    }
    next();
  });
  // 2) Authentication stub (identity comes from the token only)
  app.use(authenticate);
  // 3) Body parsing after locale and token, so a malformed JSON body gets a localized 400
  //    and never hides a 401 (order agreed on PR #39, G7).
  app.use(express.json());

  app.get("/subscriptions", (req, res) => {
    const { userId } = locals(res);
    const raw = req.query.status;
    let status: SubscriptionStatus | undefined;
    if (raw !== undefined) status = parseStatus(raw);
    res.json(repo.list(userId, status));
  });

  app.post("/subscriptions", (req, res) => {
    const { userId } = locals(res);
    const data = parseNewSubscription(req.body);
    if (repo.existsByName(userId, data.name)) throw duplicate();
    const created = repo.create(userId, data);
    res.status(201).location(`/subscriptions/${created.id}`).json(created);
  });

  app.get("/subscriptions/:id", (req, res) => {
    const sub = repo.get(locals(res).userId, req.params.id!);
    if (!sub) throw notFound();
    res.json(sub);
  });

  app.patch("/subscriptions/:id", (req, res) => {
    const { userId } = locals(res);
    const id = req.params.id!;
    const patch = parseUpdate(req.body);
    if (!repo.get(userId, id)) throw notFound();
    if (patch.name !== undefined && repo.existsByName(userId, patch.name, id)) throw duplicate();
    res.json(repo.update(userId, id, patch));
  });

  app.delete("/subscriptions/:id", (req, res) => {
    if (!repo.remove(locals(res).userId, req.params.id!)) throw notFound();
    res.status(204).end();
  });

  app.get("/dashboard/summary", (req, res) => {
    const { userId } = locals(res);
    const raw = req.query.baseCurrency;
    let base: Currency = "TRY";
    if (raw !== undefined) {
      if (typeof raw !== "string" || !(CURRENCIES as readonly string[]).includes(raw)) throw invalidCurrency();
      base = raw as Currency;
    }
    res.json(summarize(repo.list(userId), base));
  });

  app.use((_req, _res, next) => next(new ApiError(404, "NOT_FOUND", "route")));

  // RFC 9457 problem+json, localized by Accept-Language
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    let api: ApiError;
    if (err instanceof ApiError) api = err;
    else if (isJsonSyntaxError(err)) api = invalidInput("json");
    else {
      console.error(err);
      api = new ApiError(500, "INTERNAL_ERROR", "internal");
    }
    const locale: Locale = (locals(res).locale as Locale | undefined) ?? "en-US";
    const code: ErrorCode = api.code;
    if (api.status === 401) res.setHeader("WWW-Authenticate", "Bearer");
    res
      .status(api.status)
      .set("Content-Language", locale)
      .type("application/problem+json")
      .json({ type: "about:blank", title: title(locale, code), status: api.status, code, detail: detail(locale, api.detailKey) });
  });

  return app;
}

const isJsonSyntaxError = (e: unknown) => e instanceof SyntaxError && "body" in (e as object);
export { STATUSES };
