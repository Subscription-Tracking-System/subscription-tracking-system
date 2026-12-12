import { randomBytes } from "node:crypto";
import express from "express";
import { TokenService } from "./auth/tokens.js";
import { authFilter, TokenAuth, type AuthStub } from "./http/auth.js";
import { meController, publicAuthController } from "./http/auth-controller.js";
import { InMemoryAccountRepository, type AccountRepository } from "./repository/account-repository.js";
import type { PasswordResetRepository } from "./repository/password-reset-repository.js";
import { AuthService } from "./services/auth-service.js";
import { budgetController } from "./http/budget-controller.js";
import { notificationController } from "./http/notification-controller.js";
import { LogMailer, type Mailer } from "./mail/mailer.js";
import { InMemoryNotificationRepository, type NotificationRepository } from "./repository/notification-repository.js";
import { NotificationService } from "./services/notification-service.js";
import { dashboardController } from "./http/dashboard-controller.js";
import { localeResolver } from "./http/locale.js";
import { cors, healthRoute, securityHeaders, staticUi } from "./http/ops.js";
import { problemMapper, routeNotFound } from "./http/problem.js";
import { subscriptionsController } from "./http/subscriptions-controller.js";
import { FixedRateProvider, type ExchangeRateProvider } from "./rates/exchange-rate-provider.js";
import { InMemoryBudgetRepository, type BudgetRepository } from "./repository/budget-repository.js";
import { InMemorySubscriptionRepository, type SubscriptionRepository } from "./repository/subscription-repository.js";
import { BudgetService } from "./services/budget-service.js";
import { DashboardService } from "./services/dashboard-service.js";
import { InsightService } from "./services/insight-service.js";
import { SubscriptionService } from "./services/subscription-service.js";

export interface AppOptions {
  repo?: SubscriptionRepository;
  budgets?: BudgetRepository;
  notifications?: NotificationRepository;
  /** E-mail delivery for reminders (#69); defaults to writing them to the log. */
  mailer?: Mailer;
  rates?: ExchangeRateProvider;
  /** Clock for the forecast, trials and price history (tests pass a fixed date). */
  now?: () => Date;
  auth?: AuthStub;
  /** Local accounts (sign-up / sign-in). */
  accounts?: AccountRepository;
  /** Password reset requests (forgot password). */
  passwordResets?: PasswordResetRepository;
  /** Public address of the web UI for links in e-mails (APP_URL). */
  appUrl?: string;
  /** Secret for signing session tokens (JWT_SECRET, at least 32 bytes); random per start when unset. */
  tokenSecret?: Buffer;
  /** Accept the Sprint 1 test tokens (AUTH_TEST_TOKENS). Default true; must be false on a public deployment. */
  testTokens?: boolean;
  /** Origins allowed for cross-origin browser calls (see http/ops.ts). */
  corsOrigins?: readonly string[];
  /** Folder of the built UI to serve on the same origin (see http/ops.ts). */
  staticDir?: string;
  /** Readiness check for GET /health, e.g. a database ping; throws when not ready. */
  healthCheck?: () => void;
}

/**
 * REST API container wiring, following docs/architecture/architecture.md (C4 level 3):
 * Locale Resolver -> Auth Filter -> body parsing -> Controllers -> Services -> Repository /
 * Exchange Rate Provider, with the Problem Mapper for every error.
 */
export function createApp(options: AppOptions = {}) {
  return buildApp(options).app;
}

/** createApp() plus the services the server needs outside HTTP (the reminder scheduler). */
export function buildApp(options: AppOptions = {}) {
  const repo = options.repo ?? new InMemorySubscriptionRepository();
  const budgets = options.budgets ?? new InMemoryBudgetRepository();
  const rates = options.rates ?? new FixedRateProvider();
  const now = options.now ?? (() => new Date());
  const subscriptions = new SubscriptionService(repo, now);
  const dashboard = new DashboardService(repo, rates, budgets, now);
  const insights = new InsightService(repo, rates, budgets, now);
  const tokens = new TokenService(options.tokenSecret ?? randomBytes(32), now);
  const mailer = options.mailer ?? new LogMailer();
  const auth = new AuthService(options.accounts ?? new InMemoryAccountRepository(), tokens, now, {
    mailer,
    ...(options.passwordResets && { resets: options.passwordResets }),
    ...(options.appUrl && { appUrl: options.appUrl }),
  });
  const notifications = new NotificationService(options.notifications ?? new InMemoryNotificationRepository(), repo, mailer, now);

  const app = express();
  app.disable("x-powered-by");
  app.use(securityHeaders);
  if (options.corsOrigins?.length) app.use(cors(options.corsOrigins));

  // Outside the contract: no locale or token needed.
  app.use(healthRoute(options.healthCheck));
  if (options.staticDir) app.use(staticUi(options.staticDir));

  // 1) Locale Resolver, 2) Auth Filter, 3) body parsing after both, so a malformed JSON body gets a
  //    localized 400 and never hides a 401 (order agreed on PR #39, G7).
  app.use(localeResolver);
  app.use(publicAuthController(auth)); // sign-up, sign-in and password reset need no token
  app.use(authFilter(options.auth ?? new TokenAuth(tokens, options.testTokens ?? true, (id) => auth.passwordChangedAt(id))));
  app.use(express.json());

  app.use(meController(auth));
  app.use(subscriptionsController(subscriptions));
  app.use(dashboardController(dashboard, insights));
  app.use(budgetController(new BudgetService(budgets)));
  app.use(notificationController(notifications));

  app.use(routeNotFound);
  app.use(problemMapper);
  return { app, notifications };
}
