import {
  Schema,
  model,
  models,
  type Model,
  type Types,
} from "mongoose";

import { EMPTY_DOCUMENT_CONTENT } from "@/types/models";

export interface CollabDocumentRecord {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  title: string;
  content: unknown;
  createdAt: Date;
  updatedAt: Date;
}

const documentSchema = new Schema<CollabDocumentRecord>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Document owner is required."],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Title is required."],
      trim: true,
      minlength: [1, "Title is required."],
      maxlength: [200, "Title must be 200 characters or fewer."],
      default: "Untitled document",
    },
    content: {
      type: Schema.Types.Mixed,
      required: [true, "Document content is required."],
      default: () => EMPTY_DOCUMENT_CONTENT,
      validate: {
        validator(value: unknown) {
          return (
            typeof value === "object" &&
            value !== null &&
            "type" in value &&
            (value as { type?: unknown }).type === "doc"
          );
        },
        message: "Content must be a Tiptap document.",
      },
    },
  },
  {
    timestamps: true,
    collection: "documents",
  },
);

documentSchema.index({ ownerId: 1, updatedAt: -1 });

export const DocumentModel =
  (models.Document as Model<CollabDocumentRecord> | undefined) ??
  model<CollabDocumentRecord>("Document", documentSchema);
