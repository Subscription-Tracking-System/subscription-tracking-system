import { DEFAULT_FROM } from "./mail/mailer.js";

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
  /** SMTP server for reminder e-mails, e.g. smtp://mailpit:1025. SMTP_URL, unset = e-mails go to the log. */
  smtpUrl: string | undefined;
  /** Sender of reminder e-mails. MAIL_FROM. */
  mailFrom: string;
  /**
   * Brevo e-mail API key. BREVO_API_KEY, unset = not used. Takes precedence over SMTP_URL: hosts such as
   * Render's free plan block SMTP ports, and this sends over HTTPS instead. MAIL_FROM must be verified in Brevo.
   */
  brevoApiKey: string | undefined;
  /** Minutes between reminder runs. REMINDER_INTERVAL_MINUTES, default 60; 0 switches the scheduler off. */
  reminderIntervalMinutes: number;
  /** Secret for session tokens. JWT_SECRET, at least 32 characters; unset = random per start (sign-ins end on restart). */
  jwtSecret: string | undefined;
  /** Accept the Sprint 1 test tokens. AUTH_TEST_TOKENS on|off; default off when NODE_ENV=production, otherwise on. */
  testTokens: boolean;
  /**
   * Public address of the web UI, used in password reset e-mails. APP_URL, default http://localhost:PORT.
   * Never taken from the request's Host header, so a forged header cannot point the link elsewhere.
   */
  appUrl: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const rawInterval = env.REMINDER_INTERVAL_MINUTES?.trim();
  const interval = rawInterval === undefined || rawInterval === "" ? 60 : Number(rawInterval);
  if (!Number.isInteger(interval) || interval < 0 || interval > 1440) {
    throw new Error(`REMINDER_INTERVAL_MINUTES must be a whole number from 0 to 1440, got "${env.REMINDER_INTERVAL_MINUTES}"`);
  }
  const port = env.PORT === undefined || env.PORT === "" ? 8000 : Number(env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`PORT must be an integer from 1 to 65535, got "${env.PORT}"`);
  const jwtSecret = env.JWT_SECRET?.trim() || undefined;
  if (jwtSecret && jwtSecret.length < 32) throw new Error("JWT_SECRET must be at least 32 characters long");
  const rawTest = env.AUTH_TEST_TOKENS?.trim().toLowerCase();
  if (rawTest && rawTest !== "on" && rawTest !== "off") throw new Error(`AUTH_TEST_TOKENS must be "on" or "off", got "${env.AUTH_TEST_TOKENS}"`);
  const testTokens = rawTest ? rawTest === "on" : env.NODE_ENV !== "production";
  return {
    port,
    host: env.HOST?.trim() || "0.0.0.0",
    corsOrigins: (env.CORS_ORIGINS ?? "").split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean),
    staticDir: env.STATIC_DIR?.trim() || undefined,
    dbPath: env.DB_PATH?.trim() || undefined,
    smtpUrl: env.SMTP_URL?.trim() || undefined,
    mailFrom: env.MAIL_FROM?.trim() || DEFAULT_FROM,
    brevoApiKey: env.BREVO_API_KEY?.trim() || undefined,
    reminderIntervalMinutes: interval,
    jwtSecret,
    testTokens,
    appUrl: (env.APP_URL?.trim() || `http://localhost:${port}`).replace(/\/+$/, ""),
  };
}
