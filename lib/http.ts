import { z } from "zod";

export function jsonError(message: string, status: number, details?: unknown) {
  return Response.json(
    details === undefined ? { error: message } : { error: message, details },
    { status },
  );
}

export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<{ data: T } | { response: Response }> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return { response: jsonError("Request body must be valid JSON.", 400) };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      response: jsonError("Validation failed.", 400, z.flattenError(parsed.error)),
    };
  }

  return { data: parsed.data };
}
