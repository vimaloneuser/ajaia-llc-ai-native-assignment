import { jsonError, parseJsonBody } from "@/lib/http";
import { AuthError, signUpWithPassword } from "@/lib/services/auth";
import { signupSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, signupSchema);
  if ("response" in parsed) {
    return parsed.response;
  }

  try {
    const user = await signUpWithPassword(parsed.data);
    return Response.json({ user }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    return jsonError("Unable to create the account. Try again.", 500);
  }
}
