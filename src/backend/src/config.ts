/** Runtime settings from environment variables (12-factor; set them in Docker / the hosting platform). */
export interface Config {
  /** Port to listen on. PORT, default 8000 (api/openapi.yaml servers entry). */
  port: number;
  /** Interface to bind. HOST, default 0.0.0.0 so the API is reachable from outside a container. */
  host: string;
  /** Origins allowed to call the API from a browser on another origin. CORS_ORIGINS, comma-separated. */
  corsOrigins: string[];
  /** Folder with the built UI (index.html). STATIC_DIR, unset = API only. */
  staticDir: string | undefined;
  /** SQLite database file. DB_PATH, unset = in-memory storage (data is lost on restart). */
  dbPath: string | undefined;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const port = env.PORT === undefined || env.PORT === "" ? 8000 : Number(env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`PORT must be an integer from 1 to 65535, got "${env.PORT}"`);
  return {
    port,
    host: env.HOST?.trim() || "0.0.0.0",
    corsOrigins: (env.CORS_ORIGINS ?? "").split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean),
    staticDir: env.STATIC_DIR?.trim() || undefined,
    dbPath: env.DB_PATH?.trim() || undefined,
  };
}
