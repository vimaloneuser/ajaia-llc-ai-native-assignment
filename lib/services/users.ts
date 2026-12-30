import { Types } from "mongoose";

import { connectDb } from "@/lib/db";
import { UserModel } from "@/models/user";
import type { UserDocument } from "@/types/models";

export type PublicUser = {
  id: string;
  email: string;
  displayName: string;
};

function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: String(user._id),
    email: user.email,
    displayName: user.displayName,
  };
}

export async function findUserByEmail(email: string) {
  await connectDb();
  return UserModel.findOne({ email: email.toLowerCase() })
    .select("+passwordHash")
    .lean<UserDocument>();
}

export async function findUserById(id: string) {
  if (!Types.ObjectId.isValid(id)) {
    return null;
  }

  await connectDb();
  return UserModel.findById(new Types.ObjectId(id)).lean<UserDocument>();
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
  await connectDb();
  const user = await UserModel.create({
    email: input.email.toLowerCase(),
    passwordHash: input.passwordHash,
    displayName: input.displayName,
  });

  return {
    id: String(user._id),
    email: user.email,
    displayName: user.displayName,
  };
}
