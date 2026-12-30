import { compare, hash } from "bcryptjs";
import { cookies } from "next/headers";

import {
  getSessionCookieOptions,
  SESSION_COOKIE,
  signSessionToken,
} from "@/lib/auth/token";
import {
  createUser,
  findUserByEmail,
  type PublicUser,
} from "@/lib/services/users";
import type { LoginInput, SignupInput } from "@/lib/validations/auth";

const PASSWORD_SALT_ROUNDS = 12;

export class AuthError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

async function setSessionCookie(user: PublicUser) {
  const token = await signSessionToken({
    sub: user.id,
    email: user.email,
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, getSessionCookieOptions());
}

export async function signInWithPassword(input: LoginInput) {
  const user = await findUserByEmail(input.email);
  if (!user) {
    throw new AuthError("Invalid email or password.", 401);
  }

  if (!user.passwordHash) {
    throw new AuthError("Invalid email or password.", 401);
  }

  const passwordMatches = await compare(input.password, user.passwordHash);
  if (!passwordMatches) {
    throw new AuthError("Invalid email or password.", 401);
  }

  const publicUser = {
    id: String(user._id),
    email: user.email,
    displayName: user.displayName,
  };
  await setSessionCookie(publicUser);
  return publicUser;
}

export async function signUpWithPassword(input: SignupInput) {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    throw new AuthError("An account with this email already exists.", 400);
  }

  try {
    const user = await createUser({
      email: input.email,
      passwordHash: await hash(input.password, PASSWORD_SALT_ROUNDS),
      displayName: input.displayName,
    });
    await setSessionCookie(user);
    return user;
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      throw new AuthError("An account with this email already exists.", 400);
    }

    throw error;
  }
}

export async function signOut() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    ...getSessionCookieOptions(),
    maxAge: 0,
  });
}
