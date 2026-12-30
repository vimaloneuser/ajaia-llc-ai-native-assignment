import { ObjectId } from "mongodb";

import {
  canDeleteDocument,
  canEditDocumentContent,
  canReadDocument,
  canRenameDocument,
  canShareDocument,
} from "@/lib/permissions";
import {
  getDocumentSharesCollection,
  getDocumentsCollection,
} from "@/lib/mongodb";
import { findUserByEmail, getPublicUserById } from "@/lib/services/users";
import {
  EMPTY_DOCUMENT_CONTENT,
  type CollabDocument,
  type DocumentRole,
  type Json,
} from "@/types/models";

export class DocumentError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "DocumentError";
  }
}

export type DocumentSummary = {
  id: string;
  title: string;
  ownerId: string;
  role: DocumentRole;
  updatedAt: string;
  createdAt: string;
};

export type DocumentDetail = DocumentSummary & {
  content: Json;
};

function toObjectId(id: string) {
  if (!ObjectId.isValid(id)) {
    throw new DocumentError("Document not found.", 404);
  }

  return new ObjectId(id);
}

function serializeSummary(
  document: CollabDocument,
  role: DocumentRole,
): DocumentSummary {
  return {
    id: document._id.toHexString(),
    title: document.title,
    ownerId: document.ownerId.toHexString(),
    role,
    updatedAt: document.updatedAt.toISOString(),
    createdAt: document.createdAt.toISOString(),
  };
}

export async function getDocumentRole(
  userId: string,
  document: CollabDocument,
): Promise<DocumentRole | null> {
  if (document.ownerId.toHexString() === userId) {
    return "owner";
  }

  const shares = await getDocumentSharesCollection();
  const share = await shares.findOne({
    documentId: document._id,
    userId: toObjectId(userId),
  });

  return share ? "editor" : null;
}

async function getDocumentOrThrow(documentId: string) {
  const documents = await getDocumentsCollection();
  const document = await documents.findOne({ _id: toObjectId(documentId) });

  if (!document) {
    throw new DocumentError("Document not found.", 404);
  }

  return document;
}

async function requireRole(userId: string, documentId: string) {
  const document = await getDocumentOrThrow(documentId);
  const role = await getDocumentRole(userId, document);

  if (!canReadDocument(role)) {
    throw new DocumentError("Document not found.", 404);
  }

  return { document, role: role as DocumentRole };
}

export async function listDocuments(
  userId: string,
  view: "mine" | "shared",
): Promise<DocumentSummary[]> {
  const documents = await getDocumentsCollection();

  if (view === "mine") {
    const owned = await documents
      .find({ ownerId: toObjectId(userId) })
      .sort({ updatedAt: -1 })
      .toArray();

    return owned.map((document) => serializeSummary(document, "owner"));
  }

  const shares = await getDocumentSharesCollection();
  const shared = await shares.find({ userId: toObjectId(userId) }).toArray();
  const ids = shared.map((share) => share.documentId);

  if (!ids.length) {
    return [];
  }

  const sharedDocuments = await documents
    .find({ _id: { $in: ids } })
    .sort({ updatedAt: -1 })
    .toArray();

  return sharedDocuments.map((document) => serializeSummary(document, "editor"));
}

export async function createDocument(
  userId: string,
  input?: { title?: string; content?: Json },
) {
  const documents = await getDocumentsCollection();
  const now = new Date();
  const document: CollabDocument = {
    _id: new ObjectId(),
    ownerId: toObjectId(userId),
    title: input?.title?.trim() || "Untitled document",
    content: input?.content ?? EMPTY_DOCUMENT_CONTENT,
    createdAt: now,
    updatedAt: now,
  };

  await documents.insertOne(document);
  return {
    ...serializeSummary(document, "owner"),
    content: document.content,
  } satisfies DocumentDetail;
}

export async function getDocumentForUser(userId: string, documentId: string) {
  const { document, role } = await requireRole(userId, documentId);
  return {
    ...serializeSummary(document, role),
    content: document.content,
  } satisfies DocumentDetail;
}

export async function updateDocument(
  userId: string,
  documentId: string,
  input: { title?: string; content?: Json; baseUpdatedAt?: string },
) {
  const { document, role } = await requireRole(userId, documentId);

  if (input.title !== undefined && !canRenameDocument(role)) {
    throw new DocumentError("Only the owner can rename this document.", 403);
  }

  if (input.content !== undefined && !canEditDocumentContent(role)) {
    throw new DocumentError("You cannot edit this document.", 403);
  }

  if (
    input.baseUpdatedAt &&
    document.updatedAt.toISOString() !==
      new Date(input.baseUpdatedAt).toISOString()
  ) {
    throw new DocumentError(
      "This document changed since it was loaded. Reload to get the latest version.",
      409,
      {
        document: {
          ...serializeSummary(document, role),
          content: document.content,
        },
      },
    );
  }

  const documents = await getDocumentsCollection();
  const now = new Date();
  const updatedAt =
    now.getTime() <= document.updatedAt.getTime()
      ? new Date(document.updatedAt.getTime() + 1)
      : now;
  const nextTitle = input.title ?? document.title;
  const nextContent = input.content ?? document.content;

  await documents.updateOne(
    { _id: document._id },
    {
      $set: {
        title: nextTitle,
        content: nextContent,
        updatedAt,
      },
    },
  );

  return {
    ...serializeSummary({ ...document, title: nextTitle, updatedAt }, role),
    content: nextContent,
  } satisfies DocumentDetail;
}

export async function deleteDocument(userId: string, documentId: string) {
  const { document, role } = await requireRole(userId, documentId);

  if (!canDeleteDocument(role)) {
    throw new DocumentError("Only the owner can delete this document.", 403);
  }

  const documents = await getDocumentsCollection();
  const shares = await getDocumentSharesCollection();
  await Promise.all([
    documents.deleteOne({ _id: document._id }),
    shares.deleteMany({ documentId: document._id }),
  ]);
}

export async function listShares(userId: string, documentId: string) {
  const { document, role } = await requireRole(userId, documentId);

  if (!canShareDocument(role)) {
    throw new DocumentError("Only the owner can manage sharing.", 403);
  }

  const shares = await getDocumentSharesCollection();
  const records = await shares.find({ documentId: document._id }).toArray();

  return Promise.all(
    records.map(async (share) => {
      const user = await getPublicUserById(share.userId.toHexString());
      return {
        userId: share.userId.toHexString(),
        email: user?.email ?? "",
        displayName: user?.displayName ?? "Unknown user",
        createdAt: share.createdAt.toISOString(),
      };
    }),
  );
}

export async function shareDocument(
  userId: string,
  documentId: string,
  email: string,
) {
  const { document, role } = await requireRole(userId, documentId);

  if (!canShareDocument(role)) {
    throw new DocumentError("Only the owner can share this document.", 403);
  }

  const recipient = await findUserByEmail(email);
  if (!recipient) {
    throw new DocumentError("No registered user found with that email.", 404);
  }

  if (recipient._id.toHexString() === userId) {
    throw new DocumentError("You cannot share a document with yourself.", 400);
  }

  const shares = await getDocumentSharesCollection();

  try {
    await shares.insertOne({
      _id: new ObjectId(),
      documentId: document._id,
      userId: recipient._id,
      createdAt: new Date(),
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      throw new DocumentError("This document is already shared with that user.", 409);
    }
    throw error;
  }

  return {
    userId: recipient._id.toHexString(),
    email: recipient.email,
    displayName: recipient.displayName,
  };
}

export async function unshareDocument(
  userId: string,
  documentId: string,
  sharedUserId: string,
) {
  const { document, role } = await requireRole(userId, documentId);

  if (!canShareDocument(role)) {
    throw new DocumentError("Only the owner can manage sharing.", 403);
  }

  const shares = await getDocumentSharesCollection();
  const result = await shares.deleteOne({
    documentId: document._id,
    userId: toObjectId(sharedUserId),
  });

  if (!result.deletedCount) {
    throw new DocumentError("Share not found.", 404);
  }
}
