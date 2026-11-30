import { Router } from "express";
import type { DashboardService } from "../services/dashboard-service.js";
import { parseBaseCurrency } from "./validation.js";
import { userOf } from "./locale.js";

/** Dashboard Controller: getDashboardSummary (FR-08, FR-09; baseCurrency defaults to TRY). */
export function dashboardController(service: DashboardService) {
  const r = Router();
  r.get("/dashboard/summary", (req, res) => {
    res.json(service.summary(userOf(res), parseBaseCurrency(req.query.baseCurrency)));
  });
  return r;
}
