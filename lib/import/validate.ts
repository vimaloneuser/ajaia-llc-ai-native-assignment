export const MAX_IMPORT_BYTES = 1_000_000;
export const ALLOWED_IMPORT_EXTENSIONS = [".txt", ".md"] as const;

export class ImportValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImportValidationError";
  }
}

export function getFileExtension(filename: string) {
  const index = filename.lastIndexOf(".");
  return index >= 0 ? filename.slice(index).toLowerCase() : "";
}

export function validateImportFile(file: {
  name: string;
  size: number;
  type?: string;
}) {
  const extension = getFileExtension(file.name);

  if (
    !ALLOWED_IMPORT_EXTENSIONS.includes(
      extension as (typeof ALLOWED_IMPORT_EXTENSIONS)[number],
    )
  ) {
    throw new ImportValidationError("Only .txt and .md files can be imported.");
  }

  if (file.size <= 0) {
    throw new ImportValidationError("The selected file is empty.");
  }

  if (file.size > MAX_IMPORT_BYTES) {
    throw new ImportValidationError("Files must be 1 MB or smaller.");
  }

  return extension as ".txt" | ".md";
}

export function titleFromFilename(filename: string) {
  const extension = getFileExtension(filename);
  const base = filename.slice(0, filename.length - extension.length).trim();
  return base.slice(0, 200) || "Imported document";
}
