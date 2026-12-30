function readRequired(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function getMongoUri(): string {
  return readRequired("MONGODB_URI", process.env.MONGODB_URI);
}

export function getAuthSecret(): string {
  return readRequired("AUTH_SECRET", process.env.AUTH_SECRET);
}
