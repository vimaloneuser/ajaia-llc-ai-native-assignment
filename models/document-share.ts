import {
  Schema,
  model,
  models,
  type Model,
  type Types,
} from "mongoose";

export interface DocumentShareRecord {
  _id: Types.ObjectId;
  documentId: Types.ObjectId;
  userId: Types.ObjectId;
  createdAt: Date;
}

const documentShareSchema = new Schema<DocumentShareRecord>(
  {
    documentId: {
      type: Schema.Types.ObjectId,
      ref: "Document",
      required: [true, "Document is required."],
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Shared user is required."],
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: "document_shares",
  },
);

documentShareSchema.index({ documentId: 1, userId: 1 }, { unique: true });

export const DocumentShareModel =
  (models.DocumentShare as Model<DocumentShareRecord> | undefined) ??
  model<DocumentShareRecord>("DocumentShare", documentShareSchema);
