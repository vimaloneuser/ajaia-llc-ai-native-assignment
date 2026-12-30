import { notFound, redirect } from "next/navigation";

import { DocumentEditor } from "@/components/editor/document-editor";
import { DocumentSidebar } from "@/components/documents/document-sidebar";
import { AppShell } from "@/components/layout/app-shell";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { DocumentError, getDocumentForUser } from "@/lib/services/documents";
import { getPublicUserById } from "@/lib/services/users";

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const profile = await getPublicUserById(user.id);
  const email = profile?.email ?? user.email ?? "Unknown email";

  let document;
  try {
    document = await getDocumentForUser(user.id, id);
  } catch (error) {
    if (error instanceof DocumentError && error.status === 404) {
      notFound();
    }

    throw error;
  }

  return (
    <AppShell
      email={email}
      sidebar={
        <DocumentSidebar view={document.role === "owner" ? "mine" : "shared"} />
      }
    >
      <DocumentEditor document={document} />
    </AppShell>
  );
}
