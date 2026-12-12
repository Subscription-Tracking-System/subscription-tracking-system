import { normalizeName } from "../domain/name-normalizer.js";
import type { PriceChange, Subscription, SubscriptionStatus } from "../types.js";

/** Thrown by save() when the user already has another subscription with the same normalized name. */
export class DuplicateNameError extends Error {
  constructor() {
    super("duplicate subscription name");
  }
}

/**
 * Subscription Repository (architecture.md, class diagram; NFR-MNT-04). Every method is scoped by the
 * owner's userId, so one user can never read or change another user's data (FR-12, BR-06).
 * The in-memory store can be replaced by a database without changing the services.
 */
export interface SubscriptionRepository {
  findByUser(userId: string, status?: SubscriptionStatus): Subscription[];
  findById(userId: string, id: string): Subscription | undefined;
  existsByNormalizedName(userId: string, normalized: string, excludeId?: string): boolean;
  /** New id for a subscription that is about to be saved. */
  nextId(): string;
  /**
   * Inserts or replaces by id. Enforces "(userId, normalized name) is unique" itself, so the rule
   * holds even if two requests passed the existsByNormalizedName check (note in the class diagram,
   * NFR-REL-03). Throws DuplicateNameError on a clash.
   */
  save(userId: string, sub: Subscription): Subscription;
  /** True if something was deleted. Also forgets the subscription's price change. */
  delete(userId: string, id: string): boolean;
  /** Keeps the latest price change of a subscription (savings assistant: price increases). */
  recordPriceChange(userId: string, change: PriceChange): void;
  /** Forgets the price change of a subscription (e.g. after a currency change). */
  clearPriceChange(userId: string, subscriptionId: string): void;
  findPriceChanges(userId: string): PriceChange[];
}

/** In-memory implementation (release 1, see the known limitations in docs/sprint-3/mvp-integration.md). */
export class InMemorySubscriptionRepository implements SubscriptionRepository {
  private readonly byUser = new Map<string, Subscription[]>();
  private readonly priceChanges = new Map<string, Map<string, PriceChange>>();
  private seq = 8090;

  private bucket(userId: string) {
    let b = this.byUser.get(userId);
    if (!b) this.byUser.set(userId, (b = []));
    return b;
  }

  findByUser(userId: string, status?: SubscriptionStatus) {
    return this.bucket(userId).filter((s) => !status || s.status === status).map((s) => ({ ...s }));
  }

  findById(userId: string, id: string) {
    const s = this.bucket(userId).find((x) => x.id === id);
    return s ? { ...s } : undefined;
  }

  existsByNormalizedName(userId: string, normalized: string, excludeId?: string) {
    return this.clash(userId, normalized, excludeId);
  }

  private clash(userId: string, normalized: string, excludeId?: string) {
    return this.bucket(userId).some((s) => s.id !== excludeId && normalizeName(s.name) === normalized);
  }

  nextId() {
    return `SUB-${++this.seq}`;
  }

  save(userId: string, sub: Subscription) {
    // Check and write happen in one synchronous step: no other request can run in between.
    if (this.clash(userId, normalizeName(sub.name), sub.id)) throw new DuplicateNameError();
    const b = this.bucket(userId);
    const copy = { ...sub };
    const i = b.findIndex((x) => x.id === sub.id);
    if (i >= 0) b[i] = copy;
    else b.push(copy);
    return { ...copy };
  }

  delete(userId: string, id: string) {
    const b = this.bucket(userId);
    const i = b.findIndex((x) => x.id === id);
    if (i < 0) return false;
    b.splice(i, 1);
    this.clearPriceChange(userId, id);
    return true;
  }

  private changes(userId: string) {
    let c = this.priceChanges.get(userId);
    if (!c) this.priceChanges.set(userId, (c = new Map()));
    return c;
  }

  recordPriceChange(userId: string, change: PriceChange) {
    this.changes(userId).set(change.subscriptionId, { ...change });
  }

  clearPriceChange(userId: string, subscriptionId: string) {
    this.changes(userId).delete(subscriptionId);
  }

  findPriceChanges(userId: string) {
    return [...this.changes(userId).values()].map((c) => ({ ...c }));
  }
}
