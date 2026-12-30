import type { DocumentRole } from "@/types/models";

export function canReadDocument(role: DocumentRole | null): boolean {
  return role === "owner" || role === "editor";
}

export function canEditDocumentContent(role: DocumentRole | null): boolean {
  return role === "owner" || role === "editor";
}

export function canRenameDocument(role: DocumentRole | null): boolean {
  return role === "owner";
}

export function canShareDocument(role: DocumentRole | null): boolean {
  return role === "owner";
}

export function canDeleteDocument(role: DocumentRole | null): boolean {
  return role === "owner";
}
