import { ObjectId } from "mongodb";
import { beforeEach, describe, expect, it, vi } from "vitest";

const documents = new Map<string, Record<string, unknown>>();
const shares: Array<Record<string, unknown>> = [];
const users = new Map<string, { _id: ObjectId; email: string; displayName: string }>();

vi.mock("@/lib/mongodb", () => ({
  getDocumentsCollection: async () => ({
    findOne: async (query: { _id: ObjectId }) =>
      documents.get(query._id.toHexString()) ?? null,
    find: (query: { ownerId?: ObjectId; _id?: { $in: ObjectId[] } }) => ({
      sort: () => ({
        toArray: async () =>
          [...documents.values()].filter((document) => {
            if (query.ownerId) {
              return (
                (document.ownerId as ObjectId).toHexString() ===
                query.ownerId.toHexString()
              );
            }
            const ids = query._id?.$in.map((id) => id.toHexString()) ?? [];
            return ids.includes((document._id as ObjectId).toHexString());
          }),
      }),
    }),
    insertOne: async (document: { _id: ObjectId }) => {
      documents.set(document._id.toHexString(), document);
    },
    updateOne: async (
      query: { _id: ObjectId },
      update: { $set: Record<string, unknown> },
    ) => {
      const current = documents.get(query._id.toHexString());
      if (current) {
        documents.set(query._id.toHexString(), { ...current, ...update.$set });
      }
    },
    deleteOne: async (query: { _id: ObjectId }) => {
      documents.delete(query._id.toHexString());
    },
  }),
  getDocumentSharesCollection: async () => ({
    findOne: async (query: { documentId: ObjectId; userId: ObjectId }) =>
      shares.find(
        (share) =>
          (share.documentId as ObjectId).equals(query.documentId) &&
          (share.userId as ObjectId).equals(query.userId),
      ) ?? null,
    find: (query: { documentId?: ObjectId; userId?: ObjectId }) => ({
      toArray: async () =>
        shares.filter((share) => {
          if (query.documentId) {
            return (share.documentId as ObjectId).equals(query.documentId);
          }
          if (query.userId) {
            return (share.userId as ObjectId).equals(query.userId);
          }
          return true;
        }),
    }),
    insertOne: async (share: Record<string, unknown>) => {
      const duplicate = shares.some(
        (existing) =>
          (existing.documentId as ObjectId).equals(share.documentId as ObjectId) &&
          (existing.userId as ObjectId).equals(share.userId as ObjectId),
      );
      if (duplicate) {
        const error = new Error("duplicate") as Error & { code: number };
        error.code = 11000;
        throw error;
      }
      shares.push(share);
    },
    deleteOne: async (query: { documentId: ObjectId; userId: ObjectId }) => {
      const index = shares.findIndex(
        (share) =>
          (share.documentId as ObjectId).equals(query.documentId) &&
          (share.userId as ObjectId).equals(query.userId),
      );
      if (index === -1) {
        return { deletedCount: 0 };
      }
      shares.splice(index, 1);
      return { deletedCount: 1 };
    },
    deleteMany: async (query: { documentId: ObjectId }) => {
      for (let index = shares.length - 1; index >= 0; index -= 1) {
        if ((shares[index].documentId as ObjectId).equals(query.documentId)) {
          shares.splice(index, 1);
        }
      }
    },
  }),
}));

vi.mock("@/lib/services/users", () => ({
  findUserByEmail: async (email: string) =>
    [...users.values()].find((user) => user.email === email.toLowerCase()) ?? null,
  getPublicUserById: async (id: string) => {
    const user = [...users.values()].find((item) => item._id.toHexString() === id);
    return user
      ? { id, email: user.email, displayName: user.displayName }
      : null;
  },
}));

const ownerId = new ObjectId();
const editorId = new ObjectId();
const strangerId = new ObjectId();

describe("document authorization", () => {
  beforeEach(() => {
    documents.clear();
    shares.length = 0;
    users.clear();
    users.set(ownerId.toHexString(), {
      _id: ownerId,
      email: "alice@collabdocs.dev",
      displayName: "Alice Chen",
    });
    users.set(editorId.toHexString(), {
      _id: editorId,
      email: "bob@collabdocs.dev",
      displayName: "Bob Martinez",
    });
  });

  it("lets the owner rename and share, and hides the document from strangers", async () => {
    const {
      createDocument,
      getDocumentForUser,
      shareDocument,
      updateDocument,
    } = await import("@/lib/services/documents");

    const created = await createDocument(ownerId.toHexString(), {
      title: "Plan",
    });

    await expect(
      getDocumentForUser(strangerId.toHexString(), created.id),
    ).rejects.toMatchObject({ status: 404 });

    const renamed = await updateDocument(ownerId.toHexString(), created.id, {
      title: "Shared plan",
    });
    expect(renamed.title).toBe("Shared plan");

    const share = await shareDocument(
      ownerId.toHexString(),
      created.id,
      "bob@collabdocs.dev",
    );
    expect(share.email).toBe("bob@collabdocs.dev");

    await expect(
      shareDocument(editorId.toHexString(), created.id, "alice@collabdocs.dev"),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("lets a shared editor change content but not the title", async () => {
    const { createDocument, shareDocument, updateDocument } = await import(
      "@/lib/services/documents"
    );

    const created = await createDocument(ownerId.toHexString(), {
      title: "Notes",
    });
    await shareDocument(ownerId.toHexString(), created.id, "bob@collabdocs.dev");

    const saved = await updateDocument(editorId.toHexString(), created.id, {
      content: { type: "doc", content: [{ type: "paragraph" }] },
    });
    expect(saved.content).toMatchObject({ type: "doc" });

    await expect(
      updateDocument(editorId.toHexString(), created.id, { title: "Stolen title" }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("rejects a save based on an older server timestamp", async () => {
    const { createDocument, updateDocument } = await import(
      "@/lib/services/documents"
    );

    const created = await createDocument(ownerId.toHexString(), {
      title: "Draft",
    });
    const first = await updateDocument(ownerId.toHexString(), created.id, {
      content: { type: "doc", content: [{ type: "paragraph" }] },
      baseUpdatedAt: created.updatedAt,
    });

    await expect(
      updateDocument(ownerId.toHexString(), created.id, {
        content: { type: "doc", content: [] },
        baseUpdatedAt: created.updatedAt,
      }),
    ).rejects.toMatchObject({ status: 409 });

    expect(first.updatedAt).not.toBe(created.updatedAt);
  });
});
