import type { Budget } from "../types.js";

/** Storage of the monthly budget, one per user (feature 7). Scoped by the token's user id. */
export interface BudgetRepository {
  find(userId: string): Budget | undefined;
  save(userId: string, budget: Budget): Budget;
  /** True if a budget was removed. */
  delete(userId: string): boolean;
}

export class InMemoryBudgetRepository implements BudgetRepository {
  private readonly byUser = new Map<string, Budget>();
  find(userId: string) {
    const b = this.byUser.get(userId);
    return b ? { ...b } : undefined;
  }
  save(userId: string, budget: Budget) {
    this.byUser.set(userId, { ...budget });
    return { ...budget };
  }
  delete(userId: string) {
    return this.byUser.delete(userId);
  }
}
