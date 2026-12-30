import { Types } from "mongoose";

import { connectDb, isDuplicateKeyError } from "@/lib/db";
import {
  canDeleteDocument,
  canEditDocumentContent,
  canReadDocument,
  canRenameDocument,
  canShareDocument,
} from "@/lib/permissions";
import { findUserByEmail, getPublicUserById } from "@/lib/services/users";
import { DocumentModel } from "@/models/document";
import { DocumentShareModel } from "@/models/document-share";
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
  if (!Types.ObjectId.isValid(id)) {
    throw new DocumentError("Document not found.", 404);
  }

  return new Types.ObjectId(id);
}

function serializeSummary(
  document: CollabDocument,
  role: DocumentRole,
): DocumentSummary {
  return {
    id: String(document._id),
    title: document.title,
    ownerId: String(document.ownerId),
    role,
    updatedAt: document.updatedAt.toISOString(),
    createdAt: document.createdAt.toISOString(),
  };
}

export async function getDocumentRole(
  userId: string,
  document: CollabDocument,
): Promise<DocumentRole | null> {
  if (String(document.ownerId) === userId) {
    return "owner";
  }

  await connectDb();
  const share = await DocumentShareModel.findOne({
    documentId: document._id,
    userId: toObjectId(userId),
  }).lean();

  return share ? "editor" : null;
}

async function getDocumentOrThrow(documentId: string) {
  await connectDb();
  const document = await DocumentModel.findById(
    toObjectId(documentId),
  ).lean<CollabDocument>();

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
  await connectDb();

  if (view === "mine") {
    const owned = await DocumentModel.find({ ownerId: toObjectId(userId) })
      .sort({ updatedAt: -1 })
      .lean<CollabDocument[]>();

    return owned.map((document) => serializeSummary(document, "owner"));
  }

  const shared = await DocumentShareModel.find({
    userId: toObjectId(userId),
  }).lean();
  const ids = shared.map((share) => share.documentId);

  if (!ids.length) {
    return [];
  }

  const sharedDocuments = await DocumentModel.find({ _id: { $in: ids } })
    .sort({ updatedAt: -1 })
    .lean<CollabDocument[]>();

  return sharedDocuments.map((document) => serializeSummary(document, "editor"));
}

export async function createDocument(
  userId: string,
  input?: { title?: string; content?: Json },
) {
  await connectDb();
  const document = await DocumentModel.create({
    ownerId: toObjectId(userId),
    title: input?.title?.trim() || "Untitled document",
    content: input?.content ?? EMPTY_DOCUMENT_CONTENT,
  });
  const record = document.toObject() as CollabDocument;

  return {
    ...serializeSummary(record, "owner"),
    content: record.content,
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

  const now = new Date();
  const updatedAt =
    now.getTime() <= document.updatedAt.getTime()
      ? new Date(document.updatedAt.getTime() + 1)
      : now;
  const nextTitle = input.title ?? document.title;
  const nextContent = input.content ?? document.content;

  await DocumentModel.updateOne(
    { _id: document._id },
    {
      $set: {
        title: nextTitle,
        content: nextContent,
        updatedAt,
      },
    },
    { timestamps: false },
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

  await connectDb();
  await Promise.all([
    DocumentModel.deleteOne({ _id: document._id }),
    DocumentShareModel.deleteMany({ documentId: document._id }),
  ]);
}

export async function listShares(userId: string, documentId: string) {
  const { document, role } = await requireRole(userId, documentId);

  if (!canShareDocument(role)) {
    throw new DocumentError("Only the owner can manage sharing.", 403);
  }

  await connectDb();
  const records = await DocumentShareModel.find({
    documentId: document._id,
  }).lean();

  return Promise.all(
    records.map(async (share) => {
      const user = await getPublicUserById(String(share.userId));
      return {
        userId: String(share.userId),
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

  if (String(recipient._id) === userId) {
    throw new DocumentError("You cannot share a document with yourself.", 400);
  }

  await connectDb();

  try {
    await DocumentShareModel.create({
      documentId: document._id,
      userId: recipient._id,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new DocumentError("This document is already shared with that user.", 409);
    }
    throw error;
  }

  return {
    userId: String(recipient._id),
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

  await connectDb();
  const result = await DocumentShareModel.deleteOne({
    documentId: document._id,
    userId: toObjectId(sharedUserId),
  });

  if (!result.deletedCount) {
    throw new DocumentError("Share not found.", 404);
  }
}
