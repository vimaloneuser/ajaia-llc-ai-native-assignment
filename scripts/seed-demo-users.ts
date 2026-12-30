import { hash } from "bcryptjs";
import { config } from "dotenv";
import mongoose from "mongoose";

import { DEMO_ACCOUNTS } from "../lib/demo-accounts";
import { UserModel } from "../models/user";

config({ path: ".env.local" });
config();

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error("Set MONGODB_URI before seeding demo users.");
}

const mongoUriValue: string = mongoUri;

async function main() {
  await mongoose.connect(mongoUriValue);

  try {
    await UserModel.syncIndexes();

    for (const account of DEMO_ACCOUNTS) {
      const passwordHash = await hash(account.password, 12);
      await UserModel.updateOne(
        { email: account.email },
        {
          $set: {
            email: account.email,
            passwordHash,
            displayName: account.displayName,
          },
          $setOnInsert: {
            createdAt: new Date(),
          },
        },
        { upsert: true },
      );

      console.log(`Seeded ${account.email}`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
