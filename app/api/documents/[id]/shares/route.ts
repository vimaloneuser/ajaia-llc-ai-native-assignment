import { requireUser } from "@/lib/auth/require-user";
import { handleDocumentError } from "@/lib/api/documents";
import { parseJsonBody } from "@/lib/http";
import { listShares, shareDocument } from "@/lib/services/documents";
import { shareDocumentSchema } from "@/lib/validations/documents";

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
    const shares = await listShares(auth.user.id, id);
    return Response.json({ shares });
  } catch (error) {
    return handleDocumentError(error);
  }
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireUser();
  if ("response" in auth) {
    return auth.response;
  }

  const parsed = await parseJsonBody(request, shareDocumentSchema);
  if ("response" in parsed) {
    return parsed.response;
  }

  try {
    const { id } = await context.params;
    const share = await shareDocument(auth.user.id, id, parsed.data.email);
    return Response.json({ share }, { status: 201 });
  } catch (error) {
    return handleDocumentError(error);
  }
}
