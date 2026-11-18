import type { NewSubscription, Subscription, SubscriptionStatus, UpdateSubscription } from "./types.js";

/** Storage boundary. The in-memory implementation can be replaced by a database later. */
export interface SubscriptionRepository {
  list(userId: string, status?: SubscriptionStatus): Subscription[];
  get(userId: string, id: string): Subscription | undefined;
  existsByName(userId: string, name: string, exceptId?: string): boolean;
  create(userId: string, data: NewSubscription): Subscription;
  update(userId: string, id: string, patch: UpdateSubscription): Subscription | undefined;
  remove(userId: string, id: string): boolean;
}

/**
 * Duplicate-name rule: trim + case-insensitive (contract v0.4.0), locale-independent toLowerCase().
 * Turkish "İstanbul" and "istanbul" therefore do NOT collide (Ece, PR #39). The final rule (Q4) is
 * Berrin Şule's decision in the SRS; tests/api.test.ts pins the current behaviour.
 */
export const normalizeName = (name: string) => name.trim().toLowerCase();

export class InMemorySubscriptionRepository implements SubscriptionRepository {
  private readonly byUser = new Map<string, Subscription[]>();
  private seq = 8090;

  private bucket(userId: string) {
    let b = this.byUser.get(userId);
    if (!b) this.byUser.set(userId, (b = []));
    return b;
  }
  list(userId: string, status?: SubscriptionStatus) {
    return this.bucket(userId).filter((s) => !status || s.status === status).map((s) => ({ ...s }));
  }
  get(userId: string, id: string) {
    const s = this.bucket(userId).find((x) => x.id === id);
    return s ? { ...s } : undefined;
  }
  existsByName(userId: string, name: string, exceptId?: string) {
    const n = normalizeName(name);
    return this.bucket(userId).some((s) => s.id !== exceptId && normalizeName(s.name) === n);
  }
  create(userId: string, data: NewSubscription) {
    const sub: Subscription = { id: `SUB-${++this.seq}`, ...data, status: "ACTIVE" };
    this.bucket(userId).push(sub);
    return { ...sub };
  }
  update(userId: string, id: string, patch: UpdateSubscription) {
    const s = this.bucket(userId).find((x) => x.id === id);
    if (!s) return undefined;
    Object.assign(s, patch);
    return { ...s };
  }
  remove(userId: string, id: string) {
    const b = this.bucket(userId);
    const i = b.findIndex((x) => x.id === id);
    if (i < 0) return false;
    b.splice(i, 1);
    return true;
  }
}
