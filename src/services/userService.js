import mongoose from "mongoose";
import { User } from "../models/User.js";
import { AppError } from "../errors/AppError.js";

function userPublic(u) {
  const id = u.id ?? u._id?.toString();
  return { id, email: u.email, role: u.role, createdAt: u.createdAt, updatedAt: u.updatedAt };
}

function isDuplicateKey(err) {
  return err?.code === 11000;
}

/**
 * @param {string} userId
 */
export async function getUserById(userId) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError(404, "User not found");
  }
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError(404, "User not found");
  }
  return userPublic(user);
}

/**
 * @param {string} userId
 * @param {{ email: string }} input
 */
export async function updateUserEmail(userId, input) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError(404, "User not found");
  }
  try {
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { email: input.email } },
      { new: true, runValidators: true },
    ).lean();
    if (!user) {
      throw new AppError(404, "User not found");
    }
    return userPublic(user);
  } catch (e) {
    if (isDuplicateKey(e)) {
      throw new AppError(409, "Email already in use");
    }
    throw e;
  }
}

export async function listAllUsers() {
  const users = await User.find()
    .sort({ createdAt: 1 })
    .select({ email: 1, role: 1, createdAt: 1, updatedAt: 1 })
    .lean();
  return users.map((u) => userPublic(u));
}
