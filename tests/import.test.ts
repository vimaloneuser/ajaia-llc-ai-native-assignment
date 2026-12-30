import { describe, expect, it } from "vitest";

import { markdownToTiptap, textToTiptap } from "@/lib/import/convert";
import {
  ImportValidationError,
  titleFromFilename,
  validateImportFile,
} from "@/lib/import/validate";

describe("import validation", () => {
  it("accepts txt and md files under the size limit", () => {
    expect(validateImportFile({ name: "notes.txt", size: 12 })).toBe(".txt");
    expect(validateImportFile({ name: "Notes.MD", size: 12 })).toBe(".md");
  });

  it("rejects unsupported types, empty files, and oversized files", () => {
    expect(() => validateImportFile({ name: "slides.pdf", size: 20 })).toThrow(
      ImportValidationError,
    );
    expect(() => validateImportFile({ name: "empty.txt", size: 0 })).toThrow(
      /empty/i,
    );
    expect(() =>
      validateImportFile({ name: "large.md", size: 1_000_001 }),
    ).toThrow(/1 MB/);
  });

  it("uses the filename without its extension as the title", () => {
    expect(titleFromFilename("meeting notes.md")).toBe("meeting notes");
  });
});

describe("import conversion", () => {
  it("turns plain text lines into paragraphs", () => {
    const content = textToTiptap("Hello\nWorld");
    expect(content).toMatchObject({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Hello" }] },
        { type: "paragraph", content: [{ type: "text", text: "World" }] },
      ],
    });
  });

  it("turns markdown headings, lists, and emphasis into Tiptap JSON", () => {
    const content = markdownToTiptap("# Title\n\n- **Bold** item\n\n1. *Italic* item");

    expect(content).toMatchObject({
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 1 } },
        { type: "bulletList" },
        { type: "orderedList" },
      ],
    });
  });
});
