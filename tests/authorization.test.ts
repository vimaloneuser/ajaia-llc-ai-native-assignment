import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";

type StoredDocument = {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  title: string;
  content: unknown;
  createdAt: Date;
  updatedAt: Date;
};

type StoredShare = {
  _id: Types.ObjectId;
  documentId: Types.ObjectId;
  userId: Types.ObjectId;
  createdAt: Date;
};

const documents = new Map<string, StoredDocument>();
const shares: StoredShare[] = [];
const users = new Map<
  string,
  { _id: Types.ObjectId; email: string; displayName: string }
>();

vi.mock("@/lib/db", () => ({
  connectDb: async () => undefined,
  isDuplicateKeyError: (error: unknown) =>
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000,
}));

vi.mock("@/models/document", () => ({
  DocumentModel: {
    findById: (id: Types.ObjectId) => ({
      lean: async () => documents.get(id.toHexString()) ?? null,
    }),
    find: (query: { ownerId?: Types.ObjectId; _id?: { $in: Types.ObjectId[] } }) => ({
      sort: () => ({
        lean: async () =>
          [...documents.values()]
            .filter((document) => {
              if (query.ownerId) {
                return document.ownerId.equals(query.ownerId);
              }
              const ids = query._id?.$in.map((id) => id.toHexString()) ?? [];
              return ids.includes(document._id.toHexString());
            })
            .sort((left, right) => right.updatedAt.getTime() - left.updatedAt.getTime()),
      }),
    }),
    create: async (input: {
      ownerId: Types.ObjectId;
      title: string;
      content: unknown;
    }) => {
      const now = new Date();
      const document: StoredDocument = {
        _id: new Types.ObjectId(),
        ownerId: input.ownerId,
        title: input.title,
        content: input.content,
        createdAt: now,
        updatedAt: now,
      };
      documents.set(document._id.toHexString(), document);
      return {
        ...document,
        toObject: () => document,
      };
    },
    updateOne: async (
      query: { _id: Types.ObjectId },
      update: { $set: Partial<StoredDocument> },
    ) => {
      const current = documents.get(query._id.toHexString());
      if (current) {
        documents.set(query._id.toHexString(), { ...current, ...update.$set });
      }
    },
    deleteOne: async (query: { _id: Types.ObjectId }) => {
      documents.delete(query._id.toHexString());
    },
  },
}));

vi.mock("@/models/document-share", () => ({
  DocumentShareModel: {
    findOne: (query: { documentId: Types.ObjectId; userId: Types.ObjectId }) => ({
      lean: async () =>
        shares.find(
          (share) =>
            share.documentId.equals(query.documentId) &&
            share.userId.equals(query.userId),
        ) ?? null,
    }),
    find: (query: { documentId?: Types.ObjectId; userId?: Types.ObjectId }) => ({
      lean: async () =>
        shares.filter((share) => {
          if (query.documentId) {
            return share.documentId.equals(query.documentId);
          }
          if (query.userId) {
            return share.userId.equals(query.userId);
          }
          return true;
        }),
    }),
    create: async (input: {
      documentId: Types.ObjectId;
      userId: Types.ObjectId;
    }) => {
      const duplicate = shares.some(
        (share) =>
          share.documentId.equals(input.documentId) &&
          share.userId.equals(input.userId),
      );
      if (duplicate) {
        const error = new Error("duplicate") as Error & { code: number };
        error.code = 11000;
        throw error;
      }
      shares.push({
        _id: new Types.ObjectId(),
        documentId: input.documentId,
        userId: input.userId,
        createdAt: new Date(),
      });
    },
    deleteOne: async (query: {
      documentId: Types.ObjectId;
      userId: Types.ObjectId;
    }) => {
      const index = shares.findIndex(
        (share) =>
          share.documentId.equals(query.documentId) &&
          share.userId.equals(query.userId),
      );
      if (index === -1) {
        return { deletedCount: 0 };
      }
      shares.splice(index, 1);
      return { deletedCount: 1 };
    },
    deleteMany: async (query: { documentId: Types.ObjectId }) => {
      for (let index = shares.length - 1; index >= 0; index -= 1) {
        if (shares[index].documentId.equals(query.documentId)) {
          shares.splice(index, 1);
        }
      }
    },
  },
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

const ownerId = new Types.ObjectId();
const editorId = new Types.ObjectId();
const strangerId = new Types.ObjectId();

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
