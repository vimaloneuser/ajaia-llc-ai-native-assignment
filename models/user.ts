import {
  Schema,
  model,
  models,
  type Model,
  type Types,
} from "mongoose";

export interface User {
  _id: Types.ObjectId;
  email: string;
  passwordHash: string;
  displayName: string;
  createdAt: Date;
}

const userSchema = new Schema<User>(
  {
    email: {
      type: String,
      required: [true, "Email is required."],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address."],
    },
    passwordHash: {
      type: String,
      required: [true, "Password hash is required."],
      select: false,
    },
    displayName: {
      type: String,
      required: [true, "Display name is required."],
      trim: true,
      minlength: [2, "Display name must be at least 2 characters."],
      maxlength: [80, "Display name must be 80 characters or fewer."],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: "users",
  },
);

export const UserModel =
  (models.User as Model<User> | undefined) ?? model<User>("User", userSchema);
