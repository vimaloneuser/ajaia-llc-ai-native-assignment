import { requireUser } from "@/lib/auth/require-user";
import { handleDocumentError } from "@/lib/api/documents";
import { jsonError } from "@/lib/http";
import { importContentToTiptap } from "@/lib/import/convert";
import {
  ImportValidationError,
  titleFromFilename,
  validateImportFile,
} from "@/lib/import/validate";
import { createDocument } from "@/lib/services/documents";

export async function POST(request: Request) {
  const auth = await requireUser();
  if ("response" in auth) {
    return auth.response;
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Upload a .txt or .md file.", 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return jsonError("Upload a .txt or .md file.", 400);
  }

  try {
    const extension = validateImportFile(file);
    const text = await file.text();
    const document = await createDocument(auth.user.id, {
      title: titleFromFilename(file.name),
      content: importContentToTiptap(extension, text),
    });

    return Response.json({ document }, { status: 201 });
  } catch (error) {
    if (error instanceof ImportValidationError) {
      return jsonError(error.message, 400);
    }

    return handleDocumentError(error);
  }
}
