import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { openDatabase, type Database } from "./db/database.js";
import { SqliteBudgetRepository, SqliteSubscriptionRepository } from "./db/sqlite-repositories.js";

const config = loadConfig();

// Persistent storage when DB_PATH is set (#65); otherwise in-memory, as in the MVP.
let db: Database | undefined;
if (config.dbPath) db = openDatabase(config.dbPath);

const app = createApp({
  corsOrigins: config.corsOrigins,
  staticDir: config.staticDir,
  ...(db && {
    repo: new SqliteSubscriptionRepository(db),
    budgets: new SqliteBudgetRepository(db),
    healthCheck: () => { db!.prepare("SELECT 1").get(); },
  }),
});

const server = app.listen(config.port, config.host, () => {
  console.log(`Subscription Tracking API listening on http://${config.host}:${config.port}`);
  console.log(db ? `Storage: SQLite database ${config.dbPath}` : "Storage: in memory (set DB_PATH to keep data)");
  if (config.staticDir) console.log(`Serving the web UI from ${config.staticDir}`);
  if (config.corsOrigins.length) console.log(`CORS origins: ${config.corsOrigins.join(", ")}`);
  console.log("Auth stub tokens: test-token-user-1, test-token-user-2 (development and demo only)");
});

// Docker and hosting platforms stop containers with SIGTERM: finish open requests, close the
// database cleanly, then exit.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    console.log(`${signal} received, shutting down`);
    server.close(() => {
      db?.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
