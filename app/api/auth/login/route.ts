import { jsonError, parseJsonBody } from "@/lib/http";
import { AuthError, signInWithPassword } from "@/lib/services/auth";
import { loginSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, loginSchema);
  if ("response" in parsed) {
    return parsed.response;
  }

  try {
    const user = await signInWithPassword(parsed.data);
    return Response.json({ user });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    return jsonError("Unable to sign in. Try again.", 500);
  }
}
