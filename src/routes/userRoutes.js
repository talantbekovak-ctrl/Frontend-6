import { Router } from "express";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import { validate, asyncHandler } from "../middleware/validate.js";
import { updateMeBodySchema } from "../validation/schemas.js";
import * as userService from "../services/userService.js";

/**
 * @param {any} config
 */
export function createUserRoutes(config) {
  const r = Router();

  r.get(
    "/me",
    authenticate(config),
    asyncHandler(async (req, res) => {
      const user = await userService.getUserById(req.user.id);
      res.json(user);
    }),
  );

  r.patch(
    "/me",
    authenticate(config),
    validate({ body: updateMeBodySchema }),
    asyncHandler(async (req, res) => {
      const user = await userService.updateUserEmail(req.user.id, req.body);
      res.json(user);
    }),
  );

  r.get(
    ["/", ""],
    authenticate(config),
    requireAdmin,
    asyncHandler(async (_req, res) => {
      const users = await userService.listAllUsers();
      res.json({ data: users });
    }),
  );

  return r;
}
