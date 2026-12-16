import nodemailer, { type Transporter } from "nodemailer";

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

/**
 * Sends e-mails (#69). "smtp" means the e-mail is handed to a real mail service (an SMTP server, or the
 * Brevo e-mail API on hosts that block SMTP ports); "log" only writes it to the server log.
 */
export interface Mailer {
  readonly transport: "smtp" | "log";
  send(mail: Mail): Promise<void>;
}

/** SMTP delivery with nodemailer, e.g. SMTP_URL=smtp://mailpit:1025 for a local mail catcher. */
export class SmtpMailer implements Mailer {
  readonly transport = "smtp" as const;
  private readonly transporter: Transporter;

  constructor(urlOrTransporter: string | Transporter, private readonly from: string) {
    this.transporter = typeof urlOrTransporter === "string" ? nodemailer.createTransport(urlOrTransporter) : urlOrTransporter;
  }

  async send(mail: Mail) {
    await this.transporter.sendMail({ from: this.from, to: mail.to, subject: mail.subject, text: mail.text });
  }
}

/** Fallback without SMTP_URL: the e-mail is written to the log so the reminder flow can still be shown. */
export class LogMailer implements Mailer {
  readonly transport = "log" as const;
  readonly sent: Mail[] = [];
  constructor(private readonly log: (line: string) => void = console.log) {}

  async send(mail: Mail) {
    this.sent.push(mail);
    this.log(`[mail] to=${mail.to} subject=${JSON.stringify(mail.subject)}\n${mail.text}`);
  }
}

export const DEFAULT_FROM = "Subscription Tracking System <no-reply@subscription-tracker.local>";

export const BREVO_URL = "https://api.brevo.com/v3/smtp/email";
const BREVO_TIMEOUT_MS = 10_000;

/** "Team 5 <t5@example.com>" or "t5@example.com" → name and address. */
export function parseFrom(from: string): { name?: string; email: string } {
  const value = from.trim();
  const open = value.lastIndexOf("<");
  if (open === -1 || !value.endsWith(">")) return { email: value };
  const email = value.slice(open + 1, -1).trim();
  const name = value.slice(0, open).trim().replace(/^"/, "").replace(/"$/, "").trim();
  return name ? { name, email } : { email };
}

/**
 * Delivery through the Brevo transactional e-mail API over HTTPS (port 443). Render's free web services
 * block outbound SMTP (ports 25, 465 and 587) since September 2025, so SMTP_URL cannot deliver there; this
 * transport can. BREVO_API_KEY is the API key; MAIL_FROM must be a sender address verified in Brevo.
 * The key is never written to logs or errors.
 */
export class BrevoMailer implements Mailer {
  readonly transport = "smtp" as const;
  private readonly sender: { name?: string; email: string };

  constructor(
    private readonly apiKey: string,
    from: string,
    private readonly post: typeof fetch = fetch,
    private readonly url: string = BREVO_URL,
  ) {
    this.sender = parseFrom(from);
  }

  async send(mail: Mail) {
    const reply = await this.post(this.url, {
      method: "POST",
      headers: { "api-key": this.apiKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ sender: this.sender, to: [{ email: mail.to }], subject: mail.subject, textContent: mail.text }),
      signal: AbortSignal.timeout(BREVO_TIMEOUT_MS),
    });
    if (!reply.ok) {
      let detail = "";
      try { detail = ((await reply.json()) as { message?: string }).message ?? ""; } catch { /* no JSON body */ }
      const reason = detail ? ": " + detail : "";
      throw new Error(`Brevo e-mail API answered ${reply.status}${reason}`);
    }
  }
}

/** The mail transport for the settings: Brevo API key first, then SMTP_URL, otherwise the server log. */
export function createMailer(settings: { brevoApiKey?: string; smtpUrl?: string; mailFrom: string }): Mailer {
  if (settings.brevoApiKey) return new BrevoMailer(settings.brevoApiKey, settings.mailFrom);
  if (settings.smtpUrl) return new SmtpMailer(settings.smtpUrl, settings.mailFrom);
  return new LogMailer();
}

/** One line for the start-up log; never contains the API key or SMTP password. */
export function describeMailer(mailer: Mailer): string {
  if (mailer instanceof BrevoMailer) return "Brevo e-mail API";
  return mailer.transport === "smtp" ? "SMTP" : "written to this log (set BREVO_API_KEY or SMTP_URL to deliver)";
}
