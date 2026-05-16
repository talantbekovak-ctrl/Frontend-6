import mongoose from "mongoose";

/**
 * @param {string} uri
 */
export async function connectMongo(uri) {
  await mongoose.connect(uri);
}

export async function disconnectMongo() {
  await mongoose.disconnect();
}
