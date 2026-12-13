import nodemailer, { type Transporter } from "nodemailer";

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

/** Sends e-mails (#69). "smtp" delivers through an SMTP server; "log" only writes them to the server log. */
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
