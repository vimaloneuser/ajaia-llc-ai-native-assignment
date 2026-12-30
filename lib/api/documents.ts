import { jsonError } from "@/lib/http";
import { DocumentError } from "@/lib/services/documents";

export function handleDocumentError(error: unknown) {
  if (error instanceof DocumentError) {
    return jsonError(error.message, error.status, error.details);
  }

  return jsonError("Something went wrong. Try again.", 500);
}
