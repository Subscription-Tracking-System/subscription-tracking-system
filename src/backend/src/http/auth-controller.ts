import express, { Router } from "express";
import type { AuthService } from "../services/auth-service.js";
import { localeOf, userOf } from "./locale.js";
import { parseCredentials, parseForgotPassword, parseResetPassword } from "./validation.js";

/** Sign-up, sign-in and password reset (registerAccount, login, requestPasswordReset, resetPassword): no Bearer token needed. */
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
  // Forgot password: always 202, whether or not the address has an account (no account discovery).
  r.post("/auth/forgot-password", (req, res) => {
    const { email } = parseForgotPassword(req.body);
    service.requestPasswordReset(email, localeOf(res));
    res.status(202).end();
  });
  r.post("/auth/reset-password", async (req, res) => {
    const { token, password } = parseResetPassword(req.body);
    res.json(await service.resetPassword(token, password));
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
