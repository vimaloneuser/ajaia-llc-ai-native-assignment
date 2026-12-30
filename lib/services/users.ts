import { ObjectId } from "mongodb";

import { getUsersCollection } from "@/lib/mongodb";
import type { UserDocument } from "@/types/models";

export type PublicUser = {
  id: string;
  email: string;
  displayName: string;
};

function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user._id.toHexString(),
    email: user.email,
    displayName: user.displayName,
  };
}

export async function findUserByEmail(email: string) {
  const users = await getUsersCollection();
  return users.findOne({ email: email.toLowerCase() });
}

export async function findUserById(id: string) {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  const users = await getUsersCollection();
  return users.findOne({ _id: new ObjectId(id) });
}

export async function getPublicUserById(id: string) {
  const user = await findUserById(id);
  return user ? toPublicUser(user) : null;
}

export async function createUser(input: {
  email: string;
  passwordHash: string;
  displayName: string;
}) {
  const users = await getUsersCollection();
  const now = new Date();
  const id = new ObjectId();
  await users.insertOne({
    _id: id,
    email: input.email.toLowerCase(),
    passwordHash: input.passwordHash,
    displayName: input.displayName,
    createdAt: now,
  });

  return {
    id: id.toHexString(),
    email: input.email.toLowerCase(),
    displayName: input.displayName,
  };
}
