import { hash } from "bcryptjs";
import { config } from "dotenv";
import { MongoClient } from "mongodb";

import { DEMO_ACCOUNTS } from "../lib/demo-accounts";

config({ path: ".env.local" });
config();

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error("Set MONGODB_URI before seeding demo users.");
}

const mongoUriValue: string = mongoUri;

async function main() {
  const client = new MongoClient(mongoUriValue);
  await client.connect();

  try {
    const users = client.db().collection("users");
    await users.createIndex({ email: 1 }, { unique: true });

    for (const account of DEMO_ACCOUNTS) {
      const passwordHash = await hash(account.password, 12);
      await users.updateOne(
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
    await client.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
