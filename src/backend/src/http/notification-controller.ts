import { Router } from "express";
import type { NotificationService } from "../services/notification-service.js";
import { localeOf, userOf } from "./locale.js";
import { parseNotificationSettings } from "./validation.js";

/** Notification Controller (#69): getNotificationSettings, updateNotificationSettings, sendTestNotification. */
export function notificationController(service: NotificationService) {
  const r = Router();
  r.get("/notifications/settings", (_req, res) => {
    res.json(service.get(userOf(res), localeOf(res)));
  });
  r.put("/notifications/settings", (req, res) => {
    res.json(service.save(userOf(res), parseNotificationSettings(req.body), localeOf(res)));
  });
  r.post("/notifications/test", async (_req, res) => {
    res.status(202).json(await service.sendTest(userOf(res), localeOf(res)));
  });
  return r;
}
