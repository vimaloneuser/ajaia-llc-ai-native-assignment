import { cookies } from "next/headers";

import {
  SESSION_COOKIE,
  verifySessionToken,
} from "@/lib/auth/token";

export type AuthenticatedUser = {
  id: string;
  email: string | null;
};

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const session = await verifySessionToken(
    cookieStore.get(SESSION_COOKIE)?.value,
  );

  if (!session) {
    return null;
  }

  return {
    id: session.sub,
    email: session.email,
  };
}
