import { Router } from "express";
import type { BudgetService } from "../services/budget-service.js";
import { userOf } from "./locale.js";
import { parseBudget } from "./validation.js";

/** Budget Controller: getBudget, setBudget, deleteBudget (contract v0.5.0, feature 7). */
export function budgetController(service: BudgetService) {
  const r = Router();
  r.get("/budget", (_req, res) => { res.json(service.get(userOf(res))); });
  r.put("/budget", (req, res) => { res.json(service.set(userOf(res), parseBudget(req.body))); });
  r.delete("/budget", (_req, res) => { service.delete(userOf(res)); res.status(204).end(); });
  return r;
}
