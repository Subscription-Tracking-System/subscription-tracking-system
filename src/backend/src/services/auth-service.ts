import { randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "../auth/password.js";
import type { TokenService } from "../auth/tokens.js";
import { emailTaken, invalidCredentials, tooManyAttempts } from "../errors.js";
import { EmailTakenError, emailKey, type AccountRepository } from "../repository/account-repository.js";

export interface AuthResult {
  token: string;
  expiresAt: string;
  user: { id: string; email: string };
}

/** Failed sign-ins allowed per e-mail address within the window before 429. */
export const MAX_FAILED_LOGINS = 5;
export const FAILED_LOGIN_WINDOW_MS = 15 * 60 * 1000;

/**
 * Local accounts: sign-up and sign-in with e-mail and password, issuing a session token.
 * Unknown e-mail and wrong password get the same answer (no account discovery), and a dummy hash is
 * checked for unknown e-mails so both take the same time.
 */
export class AuthService {
  private readonly failures = new Map<string, { count: number; since: number }>();
  private dummyHash: Promise<string> | undefined;

  constructor(
    private readonly accounts: AccountRepository,
    private readonly tokens: TokenService,
    private readonly now: () => Date = () => new Date(),
  ) {}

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
    const ok = account
      ? await verifyPassword(password, account.passwordHash)
      : (await verifyPassword(password, await (this.dummyHash ??= hashPassword("not-a-real-password"))), false);
    if (!ok || !account) {
      const fresh = !f || now - f.since >= FAILED_LOGIN_WINDOW_MS;
      this.failures.set(key, { count: fresh ? 1 : f.count + 1, since: fresh ? now : f.since });
      throw invalidCredentials();
    }
    this.failures.delete(key);
    return this.result(account.userId, account.email);
  }

  /** The signed-in user; email is null for the development test users, which have no account. */
  me(userId: string): { id: string; email: string | null } {
    return { id: userId, email: this.accounts.findByUserId(userId)?.email ?? null };
  }

  private result(userId: string, email: string): AuthResult {
    return { ...this.tokens.issue(userId), user: { id: userId, email } };
  }
}
