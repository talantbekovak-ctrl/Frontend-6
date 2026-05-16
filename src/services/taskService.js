import mongoose from "mongoose";
import { Task } from "../models/Task.js";
import { AppError } from "../errors/AppError.js";

/**
 * @param {Record<string, any>} t
 */
function taskPublic(t) {
  const uid = t.userId;
  let userIdStr;
  /** @type {{ id: string; email: string } | undefined} */
  let owner;
  if (uid && typeof uid === "object" && "email" in uid && uid.email != null) {
    userIdStr = String(uid._id);
    owner = { id: userIdStr, email: uid.email };
  } else {
    userIdStr = String(uid);
  }
  return {
    id: String(t._id),
    title: t.title,
    description: t.description,
    completed: t.completed,
    userId: userIdStr,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
    ...(owner ? { owner } : {}),
  };
}

/**
 * @param {string} userId
 * @param {{ title: string; description?: string | null; completed?: boolean }} data
 */
export async function createTask(userId, data) {
  const task = await Task.create({
    userId,
    title: data.title,
    description: data.description ?? null,
    completed: data.completed ?? false,
  });
  return taskPublic(task.toObject());
}

/**
 * @param {{ id: string; role: string }} currentUser
 * @param {{
 *   page: number;
 *   limit: number;
 *   completed?: boolean;
 *   search?: string;
 *   sortBy: string;
 *   sortOrder: string;
 *   userId?: string;
 * }} q
 */
export async function listTasks(currentUser, q) {
  const filter = /** @type {Record<string, unknown>} */ ({});
  if (currentUser.role !== "ADMIN") {
    filter.userId = currentUser.id;
  } else if (q.userId) {
    if (!mongoose.isValidObjectId(q.userId)) {
      throw new AppError(400, "Invalid userId");
    }
    filter.userId = q.userId;
  }
  if (q.completed !== undefined) {
    filter.completed = q.completed;
  }
  if (q.search) {
    const safe = q.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.title = new RegExp(safe, "i");
  }

  const sort = { [q.sortBy]: q.sortOrder === "asc" ? 1 : -1 };
  const skip = (q.page - 1) * q.limit;

  let query = Task.find(filter).sort(sort).skip(skip).limit(q.limit).lean();
  if (currentUser.role === "ADMIN") {
    query = query.populate({ path: "userId", select: "email" });
  }
  const [items, total] = await Promise.all([query.exec(), Task.countDocuments(filter)]);
  return {
    data: items.map((t) => taskPublic(t)),
    meta: {
      page: q.page,
      limit: q.limit,
      total,
      totalPages: Math.ceil(total / q.limit) || 0,
    },
  };
}

/**
 * @param {string} taskId
 * @param {{ id: string; role: string }} currentUser
 */
export async function getTaskById(taskId, currentUser) {
  if (!mongoose.isValidObjectId(taskId)) {
    throw new AppError(404, "Task not found");
  }
  let q = Task.findById(taskId).lean();
  if (currentUser.role === "ADMIN") {
    q = q.populate({ path: "userId", select: "email" });
  }
  const task = await q.exec();
  if (!task) {
    throw new AppError(404, "Task not found");
  }
  if (currentUser.role !== "ADMIN" && String(task.userId) !== currentUser.id) {
    throw new AppError(403, "Forbidden");
  }
  return taskPublic(task);
}

/**
 * @param {string} taskId
 * @param {{ id: string; role: string }} currentUser
 * @param {{ title?: string; description?: string | null; completed?: boolean }} data
 */
export async function updateTask(taskId, currentUser, data) {
  await getTaskById(taskId, currentUser);
  const patch = /** @type {Record<string, unknown>} */ ({});
  if (data.title !== undefined) patch.title = data.title;
  if (data.description !== undefined) patch.description = data.description;
  if (data.completed !== undefined) patch.completed = data.completed;

  let q = Task.findByIdAndUpdate(taskId, { $set: patch }, { new: true, runValidators: true });
  if (currentUser.role === "ADMIN") {
    q = q.populate({ path: "userId", select: "email" });
  }
  const task = await q.lean();
  if (!task) {
    throw new AppError(404, "Task not found");
  }
  return taskPublic(task);
}

/**
 * @param {string} taskId
 * @param {{ id: string; role: string }} currentUser
 */
export async function deleteTask(taskId, currentUser) {
  await getTaskById(taskId, currentUser);
  await Task.deleteOne({ _id: taskId });
}
