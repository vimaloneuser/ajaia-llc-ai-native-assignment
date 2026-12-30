import { getAuthenticatedUser, type AuthenticatedUser } from "@/lib/auth/session";
import { jsonError } from "@/lib/http";

export async function requireUser(): Promise<
  { user: AuthenticatedUser } | { response: Response }
> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { response: jsonError("Authentication required.", 401) };
  }

  return { user };
}
