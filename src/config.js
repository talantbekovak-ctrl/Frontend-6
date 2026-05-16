function required(name, minLen = 1) {
  const v = process.env[name];
  if (!v || v.length < minLen) {
    throw new Error(`Missing or invalid env: ${name}`);
  }
  return v;
}

export function loadConfig() {
  const port = Number(process.env.PORT || 3000);
  return {
    port: Number.isFinite(port) ? port : 3000,
    nodeEnv: process.env.NODE_ENV || "development",
    mongoUri: required("MONGODB_URI"),
    jwtAccessSecret: required("JWT_ACCESS_SECRET", 32),
    jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
    jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  };
}
