import bcrypt from "bcryptjs";
import { connectMongo, disconnectMongo } from "../src/db/mongo.js";
import { User } from "../src/models/User.js";

async function main() {
  const uri = process.env.MONGODB_URI;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!uri) {
    console.error("Set MONGODB_URI in .env");
    process.exit(1);
  }
  if (!email || !password) {
    console.log("Skip seed: set ADMIN_EMAIL and ADMIN_PASSWORD in .env");
    return;
  }
  await connectMongo(uri);
  try {
    const existing = await User.findOne({ email }).lean();
    if (existing) {
      console.log("Admin already exists:", email);
      return;
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await User.create({ email, passwordHash, role: "ADMIN" });
    console.log("Seeded admin:", email);
  } finally {
    await disconnectMongo();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
