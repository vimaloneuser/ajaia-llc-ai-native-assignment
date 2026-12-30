import { getAuthenticatedUser } from "@/lib/auth/session";
import { jsonError } from "@/lib/http";
import { getPublicUserById } from "@/lib/services/users";

export async function GET() {
  const sessionUser = await getAuthenticatedUser();
  if (!sessionUser) {
    return jsonError("Authentication required.", 401);
  }

  const profile = await getPublicUserById(sessionUser.id);

  return Response.json({
    user: {
      id: sessionUser.id,
      email: profile?.email ?? sessionUser.email,
      displayName: profile?.displayName ?? null,
    },
  });
}
