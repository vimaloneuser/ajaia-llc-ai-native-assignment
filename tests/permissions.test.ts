import { describe, expect, it } from "vitest";

import {
  canDeleteDocument,
  canEditDocumentContent,
  canReadDocument,
  canRenameDocument,
  canShareDocument,
} from "@/lib/permissions";

describe("document permissions", () => {
  it("lets owners rename, share, edit, and delete", () => {
    expect(canReadDocument("owner")).toBe(true);
    expect(canEditDocumentContent("owner")).toBe(true);
    expect(canRenameDocument("owner")).toBe(true);
    expect(canShareDocument("owner")).toBe(true);
    expect(canDeleteDocument("owner")).toBe(true);
  });

  it("lets editors read and edit content only", () => {
    expect(canReadDocument("editor")).toBe(true);
    expect(canEditDocumentContent("editor")).toBe(true);
    expect(canRenameDocument("editor")).toBe(false);
    expect(canShareDocument("editor")).toBe(false);
    expect(canDeleteDocument("editor")).toBe(false);
  });

  it("denies access when the user has no role", () => {
    expect(canReadDocument(null)).toBe(false);
    expect(canEditDocumentContent(null)).toBe(false);
    expect(canRenameDocument(null)).toBe(false);
    expect(canShareDocument(null)).toBe(false);
    expect(canDeleteDocument(null)).toBe(false);
  });
});
