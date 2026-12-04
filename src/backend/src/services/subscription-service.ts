import { duplicate, notFound } from "../errors.js";
import { normalizeName } from "../domain/name-normalizer.js";
import { DuplicateNameError, type SubscriptionRepository } from "../repository/subscription-repository.js";
import type { NewSubscription, Subscription, SubscriptionStatus, UpdateSubscription } from "../types.js";

/**
 * Subscription Service (architecture.md, class diagram): business rules for create, read, update and
 * delete. Inputs are already validated by the Request Validator; identity comes from the Auth Filter.
 */
export class SubscriptionService {
  constructor(
    private readonly repo: SubscriptionRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  list(userId: string, status?: SubscriptionStatus): Subscription[] {
    return this.repo.findByUser(userId, status);
  }

  /** Missing and other users' ids give the same 404 (FR-12, BR-06). */
  get(userId: string, id: string): Subscription {
    const sub = this.repo.findById(userId, id);
    if (!sub) throw notFound();
    return sub;
  }

  /** New subscriptions start ACTIVE (FR-02); names are unique per user (BR-05, 409). */
  create(userId: string, data: NewSubscription): Subscription {
    if (this.repo.existsByNormalizedName(userId, normalizeName(data.name))) throw duplicate();
    return this.save(userId, { id: this.repo.nextId(), ...data, status: "ACTIVE" });
  }

  /**
   * Partial update; renaming to the subscription's own name is allowed. `trialEndsAt: null` removes
   * the trial. A price change in the same currency is remembered for the savings assistant.
   */
  update(userId: string, id: string, patch: UpdateSubscription): Subscription {
    const current = this.get(userId, id);
    if (patch.name !== undefined && this.repo.existsByNormalizedName(userId, normalizeName(patch.name), id)) throw duplicate();
    const { trialEndsAt, ...rest } = patch;
    const next: Subscription = { ...current, ...rest, id };
    if (trialEndsAt === null) delete next.trialEndsAt;
    else if (trialEndsAt !== undefined) next.trialEndsAt = trialEndsAt;
    const saved = this.save(userId, next);
    if (saved.currency !== current.currency) this.repo.clearPriceChange(userId, id);
    else if (saved.price !== current.price) {
      this.repo.recordPriceChange(userId, { subscriptionId: id, oldPrice: current.price, newPrice: saved.price, currency: saved.currency, changedAt: this.now().toISOString() });
    }
    return saved;
  }

  /** Permanent removal (FR-05, BR-07). */
  delete(userId: string, id: string): void {
    if (!this.repo.delete(userId, id)) throw notFound();
  }

  private save(userId: string, sub: Subscription): Subscription {
    try {
      return this.repo.save(userId, sub);
    } catch (e) {
      if (e instanceof DuplicateNameError) throw duplicate();
      throw e;
    }
  }
}
