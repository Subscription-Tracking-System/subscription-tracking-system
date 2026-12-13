/** Local accounts (sign-up / sign-in). One account per user; the e-mail is unique, case-insensitive. */
export interface Account {
  userId: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  /** Set by a password reset; session tokens issued before it are no longer accepted. */
  passwordChangedAt?: string;
}

export class EmailTakenError extends Error {
  constructor() {
    super("email taken");
  }
}

/** Case-insensitive key of an e-mail address. */
export const emailKey = (email: string) => email.trim().toLowerCase();

export interface AccountRepository {
  findByEmail(email: string): Account | undefined;
  findByUserId(userId: string): Account | undefined;
  /** Throws EmailTakenError when an account with the same e-mail (any case) exists. */
  create(account: Account): void;
  /** New password hash after a reset; also records when the password changed. */
  updatePassword(userId: string, passwordHash: string, changedAt: string): void;
}

export class InMemoryAccountRepository implements AccountRepository {
  private readonly byEmail = new Map<string, Account>();
  private readonly byUser = new Map<string, Account>();

  findByEmail(email: string) {
    const a = this.byEmail.get(emailKey(email));
    return a && { ...a };
  }
  findByUserId(userId: string) {
    const a = this.byUser.get(userId);
    return a && { ...a };
  }
  create(account: Account) {
    const key = emailKey(account.email);
    if (this.byEmail.has(key)) throw new EmailTakenError();
    this.byEmail.set(key, { ...account });
    this.byUser.set(account.userId, { ...account });
  }
  updatePassword(userId: string, passwordHash: string, changedAt: string) {
    const a = this.byUser.get(userId);
    if (!a) return;
    const next = { ...a, passwordHash, passwordChangedAt: changedAt };
    this.byUser.set(userId, next);
    this.byEmail.set(emailKey(a.email), { ...next });
  }
}
