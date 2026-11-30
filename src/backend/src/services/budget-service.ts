import { budgetNotFound } from "../errors.js";
import type { BudgetRepository } from "../repository/budget-repository.js";
import type { Budget } from "../types.js";

/** Budget Service (feature 7): one monthly spending limit per user, in any supported currency. */
export class BudgetService {
  constructor(private readonly repo: BudgetRepository) {}

  get(userId: string): Budget {
    const b = this.repo.find(userId);
    if (!b) throw budgetNotFound();
    return b;
  }

  set(userId: string, budget: Budget): Budget {
    return this.repo.save(userId, budget);
  }

  delete(userId: string): void {
    if (!this.repo.delete(userId)) throw budgetNotFound();
  }
}
