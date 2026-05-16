import { verifyAccessToken } from "../services/tokenService.js";
import { AppError } from "../errors/AppError.js";

/**
 * @param {{ jwtAccessSecret: string }} config
 */
export function authenticate(config) {
  return (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return next(new AppError(401, "Missing or invalid Authorization header"));
    }
    const token = header.slice("Bearer ".length).trim();
    if (!token) {
      return next(new AppError(401, "Missing access token"));
    }
    try {
      const payload = verifyAccessToken(token, config);
      req.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
      };
      next();
    } catch {
      next(new AppError(401, "Invalid or expired access token"));
    }
  };
}

export function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== "ADMIN") {
    return next(new AppError(403, "Admin only"));
  }
  next();
}
