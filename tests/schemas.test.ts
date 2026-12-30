import { describe, expect, it } from "vitest";

import { DocumentModel } from "@/models/document";
import { DocumentShareModel } from "@/models/document-share";
import { UserModel } from "@/models/user";

describe("mongoose schemas", () => {
  it("requires unique user email, password hash, and display name", () => {
    expect(UserModel.schema.path("email").isRequired).toBe(true);
    expect(UserModel.schema.path("passwordHash").isRequired).toBe(true);
    expect(UserModel.schema.path("displayName").isRequired).toBe(true);
    expect(UserModel.schema.path("email").options.unique).toBe(true);
    expect(UserModel.schema.path("passwordHash").options.select).toBe(false);
  });

  it("stores documents with an owner, title, and Tiptap content", () => {
    expect(DocumentModel.schema.path("ownerId").options.ref).toBe("User");
    expect(DocumentModel.schema.path("title").isRequired).toBe(true);
    expect(DocumentModel.schema.path("content").isRequired).toBe(true);
    expect(DocumentModel.schema.path("createdAt")).toBeTruthy();
    expect(DocumentModel.schema.path("updatedAt")).toBeTruthy();
  });

  it("prevents duplicate shares of the same document to the same user", () => {
    expect(DocumentShareModel.schema.path("documentId").options.ref).toBe(
      "Document",
    );
    expect(DocumentShareModel.schema.path("userId").options.ref).toBe("User");
    expect(DocumentShareModel.schema.indexes()).toEqual(
      expect.arrayContaining([
        [{ documentId: 1, userId: 1 }, expect.objectContaining({ unique: true })],
      ]),
    );
  });
});
