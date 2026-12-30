import type { Types } from "mongoose";

export type ObjectId = Types.ObjectId;

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type DocumentRole = "owner" | "editor";

export type UserDocument = {
  _id: Types.ObjectId;
  email: string;
  passwordHash?: string;
  displayName: string;
  createdAt: Date;
};

export type CollabDocument = {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  title: string;
  content: Json;
  createdAt: Date;
  updatedAt: Date;
};

export type DocumentShare = {
  _id: Types.ObjectId;
  documentId: Types.ObjectId;
  userId: Types.ObjectId;
  createdAt: Date;
};

export const EMPTY_DOCUMENT_CONTENT: Json = {
  type: "doc",
  content: [{ type: "paragraph" }],
};
