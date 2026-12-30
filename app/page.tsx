import { redirect } from "next/navigation";

import { DocumentDashboard } from "@/components/documents/document-dashboard";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getPublicUserById } from "@/lib/services/users";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  const view = params.view === "shared" ? "shared" : "mine";
  const profile = await getPublicUserById(user.id);
  const email = profile?.email ?? user.email ?? "Unknown email";

  return <DocumentDashboard email={email} view={view} />;
}
