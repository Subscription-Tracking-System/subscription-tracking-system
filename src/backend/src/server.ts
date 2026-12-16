import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";
import { openDatabase, type Database } from "./db/database.js";
import { SqliteAccountRepository, SqliteBudgetRepository, SqliteNotificationRepository, SqlitePasswordResetRepository, SqliteSubscriptionRepository } from "./db/sqlite-repositories.js";
import { createMailer, describeMailer } from "./mail/mailer.js";

const config = loadConfig();

// Persistent storage when DB_PATH is set (#65); otherwise in-memory, as in the MVP.
let db: Database | undefined;
if (config.dbPath) db = openDatabase(config.dbPath);

// E-mails (#69 reminders, #138 password reset): the Brevo API when BREVO_API_KEY is set (works where SMTP
// ports are blocked, e.g. Render's free plan), SMTP when SMTP_URL is set, otherwise written to the log.
const mailer = createMailer(config);

const { app, notifications } = buildApp({
  corsOrigins: config.corsOrigins,
  staticDir: config.staticDir,
  mailer,
  testTokens: config.testTokens,
  appUrl: config.appUrl,
  ...(config.jwtSecret && { tokenSecret: Buffer.from(config.jwtSecret, "utf8") }),
  ...(db && {
    accounts: new SqliteAccountRepository(db),
    passwordResets: new SqlitePasswordResetRepository(db),
    repo: new SqliteSubscriptionRepository(db),
    budgets: new SqliteBudgetRepository(db),
    notifications: new SqliteNotificationRepository(db),
    healthCheck: () => { db!.prepare("SELECT 1").get(); },
  }),
});

const server = app.listen(config.port, config.host, () => {
  console.log(`Subscription Tracking API listening on http://${config.host}:${config.port}`);
  console.log(db ? `Storage: SQLite database ${config.dbPath}` : "Storage: in memory (set DB_PATH to keep data)");
  console.log(`E-mails: ${describeMailer(mailer)}; reminders ${
    config.reminderIntervalMinutes ? `checked every ${config.reminderIntervalMinutes} min` : "scheduler off"}`);
  if (config.staticDir) console.log(`Serving the web UI from ${config.staticDir}`);
  if (config.corsOrigins.length) console.log(`CORS origins: ${config.corsOrigins.join(", ")}`);
  console.log(config.testTokens
    ? "Sign-in: accounts, plus test tokens test-token-user-1/-2 (development only; set AUTH_TEST_TOKENS=off on a public deployment)"
    : "Sign-in: accounts only (test tokens are off)");
  if (!config.jwtSecret) console.warn("JWT_SECRET is not set: sign-ins end when the server restarts. Set it (32+ characters) on a deployment.");
});

// Reminder scheduler: one run at start-up, then every REMINDER_INTERVAL_MINUTES. A run never overlaps
// the previous one, and the same reminder is never sent twice.
let running = false;
const runReminders = async () => {
  if (running) return;
  running = true;
  try {
    const r = await notifications.runOnce();
    if (r.emails || r.failures) console.log(`reminders: ${r.emails} e-mail(s) with ${r.reminders} reminder(s), ${r.failures} failure(s)`);
  } catch (e) {
    console.error("reminder run failed:", e instanceof Error ? e.message : e);
  } finally {
    running = false;
  }
};
const timer = config.reminderIntervalMinutes ? setInterval(runReminders, config.reminderIntervalMinutes * 60_000) : undefined;
if (timer) void runReminders();

// Docker and hosting platforms stop containers with SIGTERM: finish open requests, close the
// database cleanly, then exit.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    console.log(`${signal} received, shutting down`);
    if (timer) clearInterval(timer);
    server.close(() => {
      db?.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
