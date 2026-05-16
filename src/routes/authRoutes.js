import { Router } from "express";
import { validate, asyncHandler } from "../middleware/validate.js";
import {
  registerBodySchema,
  loginBodySchema,
  refreshBodySchema,
  logoutBodySchema,
} from "../validation/schemas.js";
import * as authService from "../services/authService.js";
import { authenticate } from "../middleware/auth.js";

/**
 * @param {any} config
 */
export function createAuthRoutes(config) {
  const r = Router();

  r.post(
    "/register",
    validate({ body: registerBodySchema }),
    asyncHandler(async (req, res) => {
      const out = await authService.register(req.body, config);
      res.status(201).json(out);
    }),
  );

  r.post(
    "/login",
    validate({ body: loginBodySchema }),
    asyncHandler(async (req, res) => {
      const out = await authService.login(req.body, config);
      res.json(out);
    }),
  );

  r.post(
    "/refresh",
    validate({ body: refreshBodySchema }),
    asyncHandler(async (req, res) => {
      const out = await authService.refreshSession(req.body.refreshToken, config);
      res.json(out);
    }),
  );

  r.post(
    "/logout",
    authenticate(config),
    validate({ body: logoutBodySchema }),
    asyncHandler(async (req, res) => {
      await authService.logout(req.user.id, req.body.refreshToken);
      res.status(204).send();
    }),
  );

  return r;
}
