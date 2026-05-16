import { User } from "../models/User.js";
import { AppError } from "../errors/AppError.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import {
  issueRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllRefreshTokensForUser,
  signAccessToken,
} from "./tokenService.js";

function userPublic(u) {
  const id = u.id ?? u._id?.toString();
  return { id, email: u.email, role: u.role, createdAt: u.createdAt, updatedAt: u.updatedAt };
}

function isDuplicateKey(err) {
  return err?.code === 11000;
}

/**
 * @param {{ email: string; password: string }} input
 * @param {any} config
 */
export async function register(input, config) {
  const passwordHash = await hashPassword(input.password);
  try {
    const user = await User.create({ email: input.email, passwordHash, role: "USER" });
    const refresh = await issueRefreshToken(user.id, config);
    const accessToken = signAccessToken(user, config);
    return {
      user: userPublic(user),
      accessToken,
      refreshToken: refresh.raw,
    };
  } catch (e) {
    if (isDuplicateKey(e)) {
      throw new AppError(409, "Email already registered");
    }
    throw e;
  }
}

/**
 * @param {{ email: string; password: string }} input
 * @param {any} config
 */
export async function login(input, config) {
  const user = await User.findOne({ email: input.email });
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }
  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) {
    throw new AppError(401, "Invalid email or password");
  }
  const refresh = await issueRefreshToken(user.id, config);
  const accessToken = signAccessToken(user, config);
  return {
    user: userPublic(user),
    accessToken,
    refreshToken: refresh.raw,
  };
}

/**
 * @param {string} refreshToken
 * @param {any} config
 */
export async function refreshSession(refreshToken, config) {
  const rotated = await rotateRefreshToken(refreshToken, config);
  if (!rotated) {
    throw new AppError(401, "Invalid or expired refresh token");
  }
  const accessToken = signAccessToken(rotated.user, config);
  return {
    user: userPublic(rotated.user),
    accessToken,
    refreshToken: rotated.refreshRaw,
  };
}

/**
 * @param {string} userId
 * @param {string | undefined} refreshToken
 */
export async function logout(userId, refreshToken) {
  if (refreshToken) {
    await revokeRefreshToken(refreshToken);
  } else {
    await revokeAllRefreshTokensForUser(userId);
  }
}
