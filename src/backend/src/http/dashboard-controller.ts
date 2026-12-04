import { Router } from "express";
import type { DashboardService } from "../services/dashboard-service.js";
import type { InsightService } from "../services/insight-service.js";
import { userOf } from "./locale.js";
import { parseBaseCurrency, parseMonths, parseSimulation } from "./validation.js";

/**
 * Dashboard Controller: getDashboardSummary (FR-08, FR-09; baseCurrency defaults to TRY),
 * getForecast, simulateDashboard and listInsights (contract v0.5.0).
 */
export function dashboardController(service: DashboardService, insights: InsightService) {
  const r = Router();
  r.get("/dashboard/summary", (req, res) => {
    res.json(service.summary(userOf(res), parseBaseCurrency(req.query.baseCurrency)));
  });
  r.get("/dashboard/forecast", (req, res) => {
    res.json(service.forecast(userOf(res), parseBaseCurrency(req.query.baseCurrency), parseMonths(req.query.months)));
  });
  r.post("/dashboard/simulation", (req, res) => {
    const body = parseSimulation(req.body);
    res.json(service.simulate(userOf(res), body.baseCurrency, body.excludeIds));
  });
  r.get("/dashboard/insights", (req, res) => {
    res.json(insights.list(userOf(res), parseBaseCurrency(req.query.baseCurrency)));
  });
  return r;
}
