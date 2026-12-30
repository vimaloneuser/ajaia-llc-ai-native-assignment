import { describe, expect, it } from "vitest";

import { loginSchema, signupSchema } from "@/lib/validations/auth";

describe("loginSchema", () => {
  it("accepts a valid email and password", () => {
    const result = loginSchema.safeParse({
      email: "Alice@CollabDocs.dev",
      password: "CollabDocs!2026",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("alice@collabdocs.dev");
    }
  });

  it("rejects an invalid email", () => {
    const result = loginSchema.safeParse({
      email: "not-an-email",
      password: "CollabDocs!2026",
    });

    expect(result.success).toBe(false);
  });
});

describe("signupSchema", () => {
  it("requires a display name and a password of at least 8 characters", () => {
    expect(
      signupSchema.safeParse({
        displayName: "A",
        email: "casey@collabdocs.dev",
        password: "short",
      }).success,
    ).toBe(false);

    expect(
      signupSchema.safeParse({
        displayName: "Casey Ng",
        email: "casey@collabdocs.dev",
        password: "CollabDocs!2026",
      }).success,
    ).toBe(true);
  });
});
