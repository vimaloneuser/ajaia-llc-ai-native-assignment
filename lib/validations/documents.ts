import { z } from "zod";

export const tiptapContentSchema = z
  .object({
    type: z.literal("doc"),
    content: z.array(z.unknown()).optional(),
  })
  .passthrough();

export const createDocumentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: "Title is required." })
    .max(200, { error: "Title must be 200 characters or fewer." })
    .optional(),
  content: tiptapContentSchema.optional(),
});

export const updateDocumentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, { error: "Title is required." })
      .max(200, { error: "Title must be 200 characters or fewer." })
      .optional(),
    content: tiptapContentSchema.optional(),
    baseUpdatedAt: z.iso.datetime().optional(),
  })
  .refine((value) => value.title !== undefined || value.content !== undefined, {
    error: "Provide a title or content to update.",
  });

export const shareDocumentSchema = z.object({
  email: z.email({ error: "Enter a valid email address." }).trim().toLowerCase(),
});

export const listDocumentsQuerySchema = z.object({
  view: z.enum(["mine", "shared"]).default("mine"),
});

export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
export type ShareDocumentInput = z.infer<typeof shareDocumentSchema>;
