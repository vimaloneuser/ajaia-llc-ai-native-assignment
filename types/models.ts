import type { ObjectId } from "mongodb";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type DocumentRole = "owner" | "editor";

export type UserDocument = {
  _id: ObjectId;
  email: string;
  passwordHash: string;
  displayName: string;
  createdAt: Date;
};

export type CollabDocument = {
  _id: ObjectId;
  ownerId: ObjectId;
  title: string;
  content: Json;
  createdAt: Date;
  updatedAt: Date;
};

export type DocumentShare = {
  _id: ObjectId;
  documentId: ObjectId;
  userId: ObjectId;
  createdAt: Date;
};

export const EMPTY_DOCUMENT_CONTENT: Json = {
  type: "doc",
  content: [{ type: "paragraph" }],
};
