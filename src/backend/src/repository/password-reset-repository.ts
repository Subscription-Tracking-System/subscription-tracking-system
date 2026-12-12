/** Password reset requests. Only the SHA-256 of the token in the e-mail link is stored. */
export interface PasswordReset {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface PasswordResetRepository {
  create(reset: PasswordReset): void;
  /**
   * Marks the reset as used and returns its user, if it exists, was not used and has not expired at
   * `now`. A second call with the same token returns undefined (a link works once).
   */
  consume(tokenHash: string, now: string): string | undefined;
  /** Drops every open reset of the user (after a successful reset, older links stop working). */
  deleteForUser(userId: string): void;
}

export class InMemoryPasswordResetRepository implements PasswordResetRepository {
  private readonly resets = new Map<string, PasswordReset & { usedAt?: string }>();

  create(reset: PasswordReset) {
    this.resets.set(reset.tokenHash, { ...reset });
  }
  consume(tokenHash: string, now: string) {
    const r = this.resets.get(tokenHash);
    if (!r || r.usedAt || r.expiresAt <= now) return undefined;
    r.usedAt = now;
    return r.userId;
  }
  deleteForUser(userId: string) {
    for (const [k, r] of this.resets) if (r.userId === userId) this.resets.delete(k);
  }
}
