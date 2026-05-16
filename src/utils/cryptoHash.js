import crypto from "crypto";

export function sha256Hex(input) {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

export function randomTokenUrlSafe(bytes = 48) {
  return crypto.randomBytes(bytes).toString("base64url");
}
