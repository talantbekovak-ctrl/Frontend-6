import jwt from "jsonwebtoken";
import { RefreshToken } from "../models/RefreshToken.js";
import { User } from "../models/User.js";
import { sha256Hex, randomTokenUrlSafe } from "../utils/cryptoHash.js";

/**
 * @param {{ id?: string; _id?: import("mongoose").Types.ObjectId; email: string; role: string }} user
 * @param {{ jwtAccessSecret: string; jwtAccessExpiresIn: string }} config
 */
export function signAccessToken(user, config) {
  const sub = user.id ?? user._id?.toString() ?? "";
  return jwt.sign(
    { sub, email: user.email, role: user.role },
    config.jwtAccessSecret,
    { expiresIn: config.jwtAccessExpiresIn },
  );
}

/**
 * @param {string} token
 * @param {{ jwtAccessSecret: string }} config
 */
export function verifyAccessToken(token, config) {
  return /** @type {jwt.JwtPayload & { sub: string; email: string; role: string }} */ (
    jwt.verify(token, config.jwtAccessSecret)
  );
}

function refreshExpiresAt(config) {
  const raw = config.jwtRefreshExpiresIn || "7d";
  const m = /^(\d+)([dhms])$/.exec(raw.trim());
  if (!m) {
    const days = 7;
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }
  const n = Number(m[1]);
  const u = m[2];
  const mult =
    u === "d"
      ? 24 * 60 * 60 * 1000
      : u === "h"
        ? 60 * 60 * 1000
        : u === "m"
          ? 60 * 1000
          : 1000;
  return new Date(Date.now() + n * mult);
}

/**
 * @param {string} userId
 * @param {{ jwtRefreshExpiresIn: string }} config
 */
export async function issueRefreshToken(userId, config) {
  const raw = randomTokenUrlSafe(48);
  const tokenHash = sha256Hex(raw);
  const expiresAt = refreshExpiresAt(config);
  await RefreshToken.create({ userId, tokenHash, expiresAt });
  return { raw, expiresAt };
}

/**
 * @param {string} rawRefresh
 * @param {{ jwtRefreshExpiresIn: string }} config
 */
export async function rotateRefreshToken(rawRefresh, config) {
  const tokenHash = sha256Hex(rawRefresh);
  const existing = await RefreshToken.findOne({ tokenHash }).lean();
  if (!existing || existing.expiresAt < new Date()) {
    return null;
  }
  await RefreshToken.deleteOne({ _id: existing._id });
  const user = await User.findById(existing.userId).lean();
  if (!user) {
    return null;
  }
  const next = await issueRefreshToken(existing.userId.toString(), config);
  return { user, refreshRaw: next.raw };
}

/**
 * @param {string} rawRefresh
 */
export async function revokeRefreshToken(rawRefresh) {
  const tokenHash = sha256Hex(rawRefresh);
  await RefreshToken.deleteOne({ tokenHash });
}

/**
 * @param {string} userId
 */
export async function revokeAllRefreshTokensForUser(userId) {
  await RefreshToken.deleteMany({ userId });
}
