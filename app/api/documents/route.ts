import { requireUser } from "@/lib/auth/require-user";
import { handleDocumentError } from "@/lib/api/documents";
import { jsonError, parseJsonBody } from "@/lib/http";
import { createDocument, listDocuments } from "@/lib/services/documents";
import {
  createDocumentSchema,
  listDocumentsQuerySchema,
} from "@/lib/validations/documents";
import type { Json } from "@/types/models";

export async function GET(request: Request) {
  const auth = await requireUser();
  if ("response" in auth) {
    return auth.response;
  }

  const url = new URL(request.url);
  const parsed = listDocumentsQuerySchema.safeParse({
    view: url.searchParams.get("view") ?? "mine",
  });

  if (!parsed.success) {
    return jsonError("Invalid document view.", 400);
  }

  try {
    const documents = await listDocuments(auth.user.id, parsed.data.view);
    return Response.json({ documents });
  } catch (error) {
    return handleDocumentError(error);
  }
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if ("response" in auth) {
    return auth.response;
  }

  const parsed = await parseJsonBody(request, createDocumentSchema);
  if ("response" in parsed) {
    return parsed.response;
  }

  try {
    const document = await createDocument(auth.user.id, {
      title: parsed.data.title,
      content: parsed.data.content as Json | undefined,
    });
    return Response.json({ document }, { status: 201 });
  } catch (error) {
    return handleDocumentError(error);
  }
}
