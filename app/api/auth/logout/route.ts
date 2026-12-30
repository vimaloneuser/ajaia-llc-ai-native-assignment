import { jsonError } from "@/lib/http";
import { AuthError, signOut } from "@/lib/services/auth";

export async function POST() {
  try {
    await signOut();
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    return jsonError("Unable to sign out. Try again.", 500);
  }
}
