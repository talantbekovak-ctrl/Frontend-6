import { z } from "zod";

export const registerBodySchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(8).max(128),
});

export const loginBodySchema = registerBodySchema;

export const refreshBodySchema = z.object({
  refreshToken: z.string().min(20).max(2048),
});

export const logoutBodySchema = z.preprocess(
  (data) => (data == null || typeof data !== "object" ? {} : data),
  z.object({
    refreshToken: z.string().min(20).max(2048).optional(),
  }),
);

export const updateMeBodySchema = z.object({
  email: z.string().trim().email().max(320),
});

export const taskIdParamsSchema = z.object({
  id: z.string().min(1).max(128),
});

export const createTaskBodySchema = z.object({
  title: z.string().trim().min(1).max(500),
  description: z.string().trim().max(5000).optional().nullable(),
  completed: z.boolean().optional(),
});

export const updateTaskBodySchema = z
  .object({
    title: z.string().trim().min(1).max(500).optional(),
    description: z.string().trim().max(5000).optional().nullable(),
    completed: z.boolean().optional(),
  })
  .refine((o) => o.title !== undefined || o.description !== undefined || o.completed !== undefined, {
    message: "At least one field required",
  });

const boolish = z.preprocess((v) => {
  if (v === undefined || v === "") return undefined;
  if (v === "true" || v === true) return true;
  if (v === "false" || v === false) return false;
  return v;
}, z.boolean().optional());

export const listTasksQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  completed: boolish,
  search: z.string().trim().min(1).max(200).optional(),
  sortBy: z.enum(["createdAt", "title", "completed"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  userId: z.string().trim().min(1).max(128).optional(),
});
