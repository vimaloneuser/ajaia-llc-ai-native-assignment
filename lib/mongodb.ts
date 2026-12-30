import { MongoClient, type Db } from "mongodb";

import { getMongoUri } from "@/lib/env";
import type {
  CollabDocument,
  DocumentShare,
  UserDocument,
} from "@/types/models";

const globalForMongo = globalThis as typeof globalThis & {
  mongoClientPromise?: Promise<MongoClient>;
  mongoIndexesReady?: Promise<void>;
};

function getClientPromise() {
  if (!globalForMongo.mongoClientPromise) {
    const client = new MongoClient(getMongoUri());
    globalForMongo.mongoClientPromise = client.connect();
  }

  return globalForMongo.mongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getClientPromise();
  const db = client.db();
  await ensureIndexes(db);
  return db;
}

export async function getUsersCollection() {
  const db = await getDb();
  return db.collection<UserDocument>("users");
}

export async function getDocumentsCollection() {
  const db = await getDb();
  return db.collection<CollabDocument>("documents");
}

export async function getDocumentSharesCollection() {
  const db = await getDb();
  return db.collection<DocumentShare>("document_shares");
}

async function ensureIndexes(db: Db) {
  if (!globalForMongo.mongoIndexesReady) {
    globalForMongo.mongoIndexesReady = (async () => {
      await Promise.all([
        db.collection("users").createIndex({ email: 1 }, { unique: true }),
        db.collection("documents").createIndex({ ownerId: 1, updatedAt: -1 }),
        db
          .collection("document_shares")
          .createIndex({ documentId: 1, userId: 1 }, { unique: true }),
        db.collection("document_shares").createIndex({ userId: 1 }),
      ]);
    })();
  }

  await globalForMongo.mongoIndexesReady;
}
