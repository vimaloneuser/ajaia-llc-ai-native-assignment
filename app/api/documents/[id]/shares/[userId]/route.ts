import { requireUser } from "@/lib/auth/require-user";
import { handleDocumentError } from "@/lib/api/documents";
import { unshareDocument } from "@/lib/services/documents";

type RouteContext = {
  params: Promise<{ id: string; userId: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireUser();
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const { id, userId } = await context.params;
    await unshareDocument(auth.user.id, id, userId);
    return Response.json({ ok: true });
  } catch (error) {
    return handleDocumentError(error);
  }
}
