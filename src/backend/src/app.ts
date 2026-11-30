import express from "express";
import { authFilter, LocalAuthStub, type AuthStub } from "./http/auth.js";
import { dashboardController } from "./http/dashboard-controller.js";
import { localeResolver } from "./http/locale.js";
import { cors, healthRoute, securityHeaders, staticUi } from "./http/ops.js";
import { problemMapper, routeNotFound } from "./http/problem.js";
import { subscriptionsController } from "./http/subscriptions-controller.js";
import { FixedRateProvider, type ExchangeRateProvider } from "./rates/exchange-rate-provider.js";
import { InMemorySubscriptionRepository, type SubscriptionRepository } from "./repository/subscription-repository.js";
import { DashboardService } from "./services/dashboard-service.js";
import { SubscriptionService } from "./services/subscription-service.js";

export interface AppOptions {
  repo?: SubscriptionRepository;
  rates?: ExchangeRateProvider;
  auth?: AuthStub;
  /** Origins allowed for cross-origin browser calls (see http/ops.ts). */
  corsOrigins?: readonly string[];
  /** Folder of the built UI to serve on the same origin (see http/ops.ts). */
  staticDir?: string;
}

/**
 * REST API container wiring, following docs/architecture/architecture.md (C4 level 3):
 * Locale Resolver -> Auth Filter -> body parsing -> Controllers -> Services -> Repository /
 * Exchange Rate Provider, with the Problem Mapper for every error.
 */
export function createApp(options: AppOptions = {}) {
  const repo = options.repo ?? new InMemorySubscriptionRepository();
  const rates = options.rates ?? new FixedRateProvider();
  const subscriptions = new SubscriptionService(repo);
  const dashboard = new DashboardService(repo, rates);

  const app = express();
  app.disable("x-powered-by");
  app.use(securityHeaders);
  if (options.corsOrigins?.length) app.use(cors(options.corsOrigins));

  // Outside the contract: no locale or token needed.
  app.use(healthRoute());
  if (options.staticDir) app.use(staticUi(options.staticDir));

  // 1) Locale Resolver, 2) Auth Filter, 3) body parsing after both, so a malformed JSON body gets a
  //    localized 400 and never hides a 401 (order agreed on PR #39, G7).
  app.use(localeResolver);
  app.use(authFilter(options.auth ?? new LocalAuthStub()));
  app.use(express.json());

  app.use(subscriptionsController(subscriptions));
  app.use(dashboardController(dashboard));

  app.use(routeNotFound);
  app.use(problemMapper);
  return app;
}
