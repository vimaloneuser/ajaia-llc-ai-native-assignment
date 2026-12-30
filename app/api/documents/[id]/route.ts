import { requireUser } from "@/lib/auth/require-user";
import { handleDocumentError } from "@/lib/api/documents";
import { parseJsonBody } from "@/lib/http";
import {
  deleteDocument,
  getDocumentForUser,
  updateDocument,
} from "@/lib/services/documents";
import { updateDocumentSchema } from "@/lib/validations/documents";
import type { Json } from "@/types/models";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireUser();
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const { id } = await context.params;
    const document = await getDocumentForUser(auth.user.id, id);
    return Response.json({ document });
  } catch (error) {
    return handleDocumentError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireUser();
  if ("response" in auth) {
    return auth.response;
  }

  const parsed = await parseJsonBody(request, updateDocumentSchema);
  if ("response" in parsed) {
    return parsed.response;
  }

  try {
    const { id } = await context.params;
    const document = await updateDocument(auth.user.id, id, {
      title: parsed.data.title,
      content: parsed.data.content as Json | undefined,
      baseUpdatedAt: parsed.data.baseUpdatedAt,
    });
    return Response.json({ document });
  } catch (error) {
    return handleDocumentError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireUser();
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const { id } = await context.params;
    await deleteDocument(auth.user.id, id);
    return Response.json({ ok: true });
  } catch (error) {
    return handleDocumentError(error);
  }
}
