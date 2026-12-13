import { existsSync } from "node:fs";
import { resolve } from "node:path";
import express, { type NextFunction, type Request, type Response, type Router } from "express";

/**
 * Operational routes for hosting (Docker / cloud). They are NOT part of api/openapi.yaml and run
 * before the Locale Resolver and Auth Filter, so health checks and browsers need no token.
 */

/**
 * GET /health -> 200 {"status":"ok"}: probe for Docker and the hosting platform. With a database the
 * check also pings it and answers 503 {"status":"unavailable"} when it cannot be reached.
 */
export function healthRoute(check?: () => void): Router {
  const r = express.Router();
  r.get("/health", (_req, res) => {
    res.set("Cache-Control", "no-store");
    try {
      check?.();
      res.json({ status: "ok" });
    } catch (e) {
      console.error("health check failed:", e instanceof Error ? e.message : e);
      res.status(503).json({ status: "unavailable" });
    }
  });
  return r;
}

/**
 * CORS for a split deployment (UI and API on different origins). Only origins listed in
 * CORS_ORIGINS get CORS headers; with an empty list nothing is added (same-origin setups:
 * Vite proxy in development, or the API serving the built UI).
 */
export function cors(allowed: readonly string[]) {
  const origins = new Set(allowed);
  return (req: Request, res: Response, next: NextFunction) => {
    const origin = req.header("origin");
    if (!origin || !origins.has(origin)) return next();
    res.vary("Origin");
    res.set({
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Expose-Headers": "Location, Content-Language, WWW-Authenticate",
    });
    if (req.method === "OPTIONS" && req.header("access-control-request-method")) {
      res.set({
        "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept-Language",
        "Access-Control-Max-Age": "600",
      });
      return void res.status(204).end();
    }
    next();
  };
}

/**
 * Serves the built web UI (src/frontend/dist) from the same origin as the API, so one container and
 * one URL run the whole app. Only GET/HEAD requests for existing files are answered here.
 */
export function staticUi(dir: string): Router {
  const root = resolve(dir);
  if (!existsSync(resolve(root, "index.html"))) throw new Error(`STATIC_DIR has no index.html: ${root}`);
  const r = express.Router();
  r.use(express.static(root, { index: "index.html", maxAge: "1h", setHeaders: (res, path) => {
    // index.html and the service worker must be revalidated, so a new deploy reaches the browser at once.
    if (path.endsWith("index.html") || path.endsWith("sw.js")) res.set("Cache-Control", "no-cache");
  } }));
  return r;
}

/** Basic hardening headers for every response. */
export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.set({ "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY" });
  next();
}
