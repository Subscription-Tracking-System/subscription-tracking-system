import express, { Router } from "express";
import type { AuthService } from "../services/auth-service.js";
import { userOf } from "./locale.js";
import { parseCredentials } from "./validation.js";

/** Sign-up and sign-in (registerAccount, login): no Bearer token needed. */
export function publicAuthController(service: AuthService) {
  const r = Router();
  r.use("/auth", express.json());
  r.post("/auth/register", async (req, res) => {
    const { email, password } = parseCredentials(req.body);
    res.status(201).json(await service.register(email, password));
  });
  r.post("/auth/login", async (req, res) => {
    const { email, password } = parseCredentials(req.body);
    res.json(await service.login(email, password));
  });
  return r;
}

/** getCurrentUser: behind the Auth Filter. */
export function meController(service: AuthService) {
  const r = Router();
  r.get("/auth/me", (_req, res) => {
    res.json(service.me(userOf(res)));
  });
  return r;
}
