import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { validate, asyncHandler } from "../middleware/validate.js";
import { AppError } from "../errors/AppError.js";
import {
  createTaskBodySchema,
  updateTaskBodySchema,
  listTasksQuerySchema,
  taskIdParamsSchema,
} from "../validation/schemas.js";
import * as taskService from "../services/taskService.js";

/**
 * @param {any} config
 */
export function createTaskRoutes(config) {
  const r = Router();
  r.use(authenticate(config));

  r.post(
    ["/", ""],
    validate({ body: createTaskBodySchema }),
    asyncHandler(async (req, res) => {
      const task = await taskService.createTask(req.user.id, req.body);
      res.status(201).json(task);
    }),
  );

  r.get(
    ["/", ""],
    validate({ query: listTasksQuerySchema }),
    asyncHandler(async (req, res) => {
      if (req.query.userId && req.user.role !== "ADMIN") {
        throw new AppError(403, "Forbidden");
      }
      const out = await taskService.listTasks(req.user, req.query);
      res.json(out);
    }),
  );

  r.get(
    "/:id",
    validate({ params: taskIdParamsSchema }),
    asyncHandler(async (req, res) => {
      const task = await taskService.getTaskById(req.params.id, req.user);
      res.json(task);
    }),
  );

  r.patch(
    "/:id",
    validate({ params: taskIdParamsSchema, body: updateTaskBodySchema }),
    asyncHandler(async (req, res) => {
      const task = await taskService.updateTask(req.params.id, req.user, req.body);
      res.json(task);
    }),
  );

  r.delete(
    "/:id",
    validate({ params: taskIdParamsSchema }),
    asyncHandler(async (req, res) => {
      await taskService.deleteTask(req.params.id, req.user);
      res.status(204).send();
    }),
  );

  return r;
}
