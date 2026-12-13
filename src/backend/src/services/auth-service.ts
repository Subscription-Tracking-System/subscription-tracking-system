import { createHash, randomBytes, randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "../auth/password.js";
import type { TokenService } from "../auth/tokens.js";
import { emailTaken, invalidCredentials, invalidResetToken, tooManyAttempts } from "../errors.js";
import type { Mailer } from "../mail/mailer.js";
import { passwordResetEmail } from "../mail/password-reset-email.js";
import { InMemoryPasswordResetRepository, type PasswordResetRepository } from "../repository/password-reset-repository.js";
import type { Locale } from "../types.js";
import { EmailTakenError, emailKey, type AccountRepository } from "../repository/account-repository.js";

export interface AuthResult {
  token: string;
  expiresAt: string;
  user: { id: string; email: string };
}

/** Failed sign-ins allowed per e-mail address within the window before 429. */
export const MAX_FAILED_LOGINS = 5;
export const FAILED_LOGIN_WINDOW_MS = 15 * 60 * 1000;
/** A reset link works once and for this long. */
export const RESET_TTL_MINUTES = 30;
/** Reset e-mails per address within the window; further requests are answered the same but send nothing. */
export const MAX_RESET_REQUESTS = 3;
export const RESET_WINDOW_MS = 15 * 60 * 1000;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** What a password reset needs besides the accounts: where the links point and how to send them. */
export interface PasswordResetOptions {
  resets?: PasswordResetRepository;
  mailer?: Mailer;
  /** Public address of the web UI, e.g. https://example.com (APP_URL). The link is <appUrl>/?reset=<token>. */
  appUrl?: string;
  log?: (line: string) => void;
}

/**
 * Local accounts: sign-up and sign-in with e-mail and password, issuing a session token.
 * Unknown e-mail and wrong password get the same answer (no account discovery), and a dummy hash is
 * checked for unknown e-mails so both take the same time.
 */
export class AuthService {
  private readonly failures = new Map<string, { count: number; since: number }>();
  private dummyHash: Promise<string> | undefined;

  private readonly resetRequests = new Map<string, { count: number; since: number }>();
  private readonly resets: PasswordResetRepository;

  constructor(
    private readonly accounts: AccountRepository,
    private readonly tokens: TokenService,
    private readonly now: () => Date = () => new Date(),
    private readonly reset: PasswordResetOptions = {},
  ) {
    this.resets = reset.resets ?? new InMemoryPasswordResetRepository();
  }

  async register(email: string, password: string): Promise<AuthResult> {
    if (this.accounts.findByEmail(email)) throw emailTaken();
    const userId = `usr_${randomUUID()}`;
    const passwordHash = await hashPassword(password);
    try {
      this.accounts.create({ userId, email, passwordHash, createdAt: this.now().toISOString() });
    } catch (e) {
      if (e instanceof EmailTakenError) throw emailTaken(); // two sign-ups at the same time
      throw e;
    }
    return this.result(userId, email);
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const key = emailKey(email);
    const now = this.now().getTime();
    const f = this.failures.get(key);
    if (f && now - f.since < FAILED_LOGIN_WINDOW_MS && f.count >= MAX_FAILED_LOGINS) throw tooManyAttempts();
    const account = this.accounts.findByEmail(email);
    const checkedHash = account?.passwordHash; // kept apart: a repository may update the account object in place
    const ok = account
      ? await verifyPassword(password, account.passwordHash)
      : (await verifyPassword(password, await (this.dummyHash ??= hashPassword("not-a-real-password"))), false);
    if (!ok || !account) {
      const fresh = !f || now - f.since >= FAILED_LOGIN_WINDOW_MS;
      this.failures.set(key, { count: fresh ? 1 : f.count + 1, since: fresh ? now : f.since });
      throw invalidCredentials();
    }
    // A reset may have set a new password while the old one was being checked: then the old password no
    // longer opens the account, so no session may come out of it.
    if (this.accounts.findByUserId(account.userId)?.passwordHash !== checkedHash) throw invalidCredentials();
    this.failures.delete(key);
    return this.result(account.userId, account.email);
  }

  /**
   * Forgot password: e-mails a one-time link to the account's address. The answer is the same whether
   * or not the address has an account, and the e-mail is sent in the background, so neither the reply
   * nor its timing tells who has an account. Only the SHA-256 of the token is stored.
   */
  requestPasswordReset(email: string, locale: Locale): void {
    const key = emailKey(email);
    const now = this.now();
    const r = this.resetRequests.get(key);
    const fresh = !r || now.getTime() - r.since >= RESET_WINDOW_MS;
    if (!fresh && r.count >= MAX_RESET_REQUESTS) return;
    this.resetRequests.set(key, { count: fresh ? 1 : r.count + 1, since: fresh ? now.getTime() : r.since });
    const account = this.accounts.findByEmail(email);
    if (!account || !this.reset.mailer) return;
    const token = randomBytes(32).toString("base64url");
    this.resets.create({
      tokenHash: sha256(token),
      userId: account.userId,
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + RESET_TTL_MINUTES * 60_000).toISOString(),
    });
    const base = (this.reset.appUrl ?? "http://localhost:8000").replace(/\/+$/, "");
    const mail = passwordResetEmail(`${base}/?reset=${token}`, RESET_TTL_MINUTES, locale);
    const log = this.reset.log ?? console.error;
    void this.reset.mailer.send({ to: account.email, ...mail }).catch((e: unknown) => log(`[mail] password reset e-mail failed: ${e instanceof Error ? e.message : String(e)}`));
  }

  /**
   * Sets a new password with the token from the e-mail and signs the user in. The token works once;
   * other open links of the user stop working, and session tokens issued before now are rejected.
   */
  async resetPassword(token: string, password: string): Promise<AuthResult> {
    const now = this.now();
    const userId = this.resets.consume(sha256(token), now.toISOString());
    const account = userId ? this.accounts.findByUserId(userId) : undefined;
    if (!userId || !account) throw invalidResetToken();
    // Remove the user's other links before the first await: a second link used at the same moment must fail,
    // so two resets can never both set a password.
    this.resets.deleteForUser(userId);
    const hash = await hashPassword(password);
    // A link requested while the password was being hashed must not outlive this reset either. From here
    // to the update nothing awaits, so no new link can slip in between.
    this.resets.deleteForUser(userId);
    // Session tokens carry whole seconds (iat). The change counts from the next whole second, so a token
    // issued earlier in this same second is rejected too; tokens issued from now on start at that second.
    // It is also always after the previous change, so a second reset in the same second still ends the
    // session that the first reset gave out.
    const previous = this.passwordChangedAt(userId);
    const sec = Math.max(Math.floor(now.getTime() / 1000) + 1, previous ? Math.floor(Date.parse(previous) / 1000) + 1 : 0);
    const changedAt = new Date(sec * 1000).toISOString();
    this.accounts.updatePassword(userId, hash, changedAt);
    this.failures.delete(emailKey(account.email));
    return this.result(userId, account.email);
  }

  /** The account behind a session token (for the Auth Filter); undefined when it does not exist. */
  sessionAccount(userId: string): { passwordChangedAt?: string } | undefined {
    const account = this.accounts.findByUserId(userId);
    return account && { passwordChangedAt: account.passwordChangedAt };
  }

  /** When the user's password was last reset (for the Auth Filter), if ever. */
  passwordChangedAt(userId: string): string | undefined {
    return this.accounts.findByUserId(userId)?.passwordChangedAt;
  }

  /** The signed-in user; email is null for the development test users, which have no account. */
  me(userId: string): { id: string; email: string | null } {
    return { id: userId, email: this.accounts.findByUserId(userId)?.email ?? null };
  }

  private result(userId: string, email: string): AuthResult {
    const changed = this.passwordChangedAt(userId);
    const notBefore = changed ? Math.floor(Date.parse(changed) / 1000) : 0;
    return { ...this.tokens.issue(userId, notBefore), user: { id: userId, email } };
  }
}
