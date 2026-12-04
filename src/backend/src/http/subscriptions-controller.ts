import { Router } from "express";
import type { SubscriptionService } from "../services/subscription-service.js";
import type { SubscriptionStatus } from "../types.js";
import { userOf } from "./locale.js";
import { parseNewSubscription, parseStatus, parseUpdate } from "./validation.js";

/** Subscriptions Controller: listSubscriptions, createSubscription, getSubscription, updateSubscription, deleteSubscription. */
export function subscriptionsController(service: SubscriptionService) {
  const r = Router();

  r.get("/subscriptions", (req, res) => {
    const raw = req.query.status;
    const status: SubscriptionStatus | undefined = raw === undefined ? undefined : parseStatus(raw);
    res.json(service.list(userOf(res), status));
  });

  r.post("/subscriptions", (req, res) => {
    const created = service.create(userOf(res), parseNewSubscription(req.body));
    res.status(201).location(`/subscriptions/${encodeURIComponent(created.id)}`).json(created);
  });

  r.get("/subscriptions/:id", (req, res) => {
    res.json(service.get(userOf(res), req.params.id!));
  });

  r.patch("/subscriptions/:id", (req, res) => {
    const patch = parseUpdate(req.body);
    res.json(service.update(userOf(res), req.params.id!, patch));
  });

  r.delete("/subscriptions/:id", (req, res) => {
    service.delete(userOf(res), req.params.id!);
    res.status(204).end();
  });

  return r;
}
