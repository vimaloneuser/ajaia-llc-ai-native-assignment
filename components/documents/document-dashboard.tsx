"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { DocumentSidebar } from "@/components/documents/document-sidebar";
import { AppShell } from "@/components/layout/app-shell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type DocumentSummary = {
  id: string;
  title: string;
  role: "owner" | "editor";
  updatedAt: string;
};

export function DocumentDashboard({
  email,
  view,
}: {
  email: string;
  view: "mine" | "shared";
}) {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setStatus("loading");
      setError(null);

      try {
        const response = await fetch(`/api/documents?view=${view}`);
        const payload = (await response.json()) as {
          error?: string;
          documents?: DocumentSummary[];
        };

        if (cancelled) {
          return;
        }

        if (!response.ok || !payload.documents) {
          setStatus("error");
          setError(payload.error ?? "Unable to load documents.");
          return;
        }

        setDocuments(payload.documents);
        setStatus("ready");
      } catch {
        if (!cancelled) {
          setStatus("error");
          setError("Unable to load documents.");
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [view]);

  async function removeDocument(id: string) {
    const response = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    if (!response.ok) {
      const payload = (await response.json()) as { error?: string };
      setError(payload.error ?? "Unable to delete the document.");
      setStatus("error");
      return;
    }

    setDocuments((current) => current.filter((document) => document.id !== id));
    router.refresh();
  }

  return (
    <AppShell email={email} sidebar={<DocumentSidebar view={view} />}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6">
        <div>
          <h1 className="text-2xl font-semibold">
            {view === "mine" ? "My Documents" : "Shared with me"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {view === "mine"
              ? "Documents you own."
              : "Documents other people shared with you."}
          </p>
        </div>

        {status === "loading" ? (
          <p className="text-sm text-muted-foreground">Loading documents...</p>
        ) : null}

        {status === "error" ? (
          <Alert variant="destructive">
            <AlertTitle>Unable to load documents</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {status === "ready" && documents.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-center ring-1 ring-foreground/10">
            <p className="font-medium">
              {view === "mine" ? "No documents yet" : "Nothing shared with you"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {view === "mine"
                ? "Create a document or import a .txt or .md file."
                : "When someone shares a document with your email, it appears here."}
            </p>
          </div>
        ) : null}

        {status === "ready" && documents.length > 0 ? (
          <ul className="grid gap-3">
            {documents.map((document) => (
              <li
                key={document.id}
                className="flex flex-col gap-3 rounded-xl bg-white p-4 ring-1 ring-foreground/10 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <Link
                    href={`/documents/${document.id}`}
                    className="block truncate text-base font-medium hover:underline"
                  >
                    {document.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    Updated {new Date(document.updatedAt).toLocaleString()} ·{" "}
                    {document.role === "owner" ? "Owner" : "Can edit"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push(`/documents/${document.id}`)}
                  >
                    Open
                  </Button>
                  {document.role === "owner" ? (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => void removeDocument(document.id)}
                    >
                      Delete
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </main>
    </AppShell>
  );
}
