import { createApp } from "./app.js";
import { loadConfig } from "./config.js";

const config = loadConfig();
const app = createApp({ corsOrigins: config.corsOrigins, staticDir: config.staticDir });

const server = app.listen(config.port, config.host, () => {
  console.log(`Subscription Tracking API listening on http://${config.host}:${config.port}`);
  if (config.staticDir) console.log(`Serving the web UI from ${config.staticDir}`);
  if (config.corsOrigins.length) console.log(`CORS origins: ${config.corsOrigins.join(", ")}`);
  console.log("Auth stub tokens: test-token-user-1, test-token-user-2 (development and demo only)");
});

// Docker and hosting platforms stop containers with SIGTERM: finish open requests, then exit.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    console.log(`${signal} received, shutting down`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
