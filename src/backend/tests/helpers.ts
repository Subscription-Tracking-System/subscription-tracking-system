import { createApp, type AppOptions } from "../src/app.js";
import { openDatabase } from "../src/db/database.js";
import { SqliteAccountRepository, SqliteBudgetRepository, SqliteNotificationRepository, SqlitePasswordResetRepository, SqliteSubscriptionRepository } from "../src/db/sqlite-repositories.js";

/** Storage the HTTP test suites run on: the vitest project "sqlite" sets TEST_STORAGE=sqlite. */
export const storage = process.env.TEST_STORAGE === "sqlite" ? "sqlite" : "memory";

/**
 * createApp() for tests. With TEST_STORAGE=sqlite every app gets its own in-memory SQLite database,
 * so the same API tests check both repository implementations.
 */
export function createTestApp(options: AppOptions = {}) {
  if (storage === "sqlite" && !options.repo && !options.budgets) {
    const db = openDatabase(":memory:");
    return createApp({
      ...options,
      repo: new SqliteSubscriptionRepository(db, options.now),
      budgets: new SqliteBudgetRepository(db, options.now),
      notifications: new SqliteNotificationRepository(db, options.now),
      accounts: new SqliteAccountRepository(db),
      passwordResets: new SqlitePasswordResetRepository(db),
    });
  }
  return createApp(options);
}
