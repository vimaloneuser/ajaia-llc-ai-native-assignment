"use client";

import Link from "next/link";
import { FilePlus, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function DocumentSidebar({
  view,
}: {
  view: "mine" | "shared";
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<"create" | "import" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function createDocument() {
    setError(null);
    setPending("create");

    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const payload = (await response.json()) as {
        error?: string;
        document?: { id: string };
      };

      if (!response.ok || !payload.document) {
        setError(payload.error ?? "Unable to create the document.");
        return;
      }

      router.push(`/documents/${payload.document.id}`);
      router.refresh();
    } catch {
      setError("Unable to create the document.");
    } finally {
      setPending(null);
    }
  }

  async function importFile(file: File) {
    setError(null);
    setPending("import");

    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/documents/import", {
        method: "POST",
        body,
      });
      const payload = (await response.json()) as {
        error?: string;
        document?: { id: string };
      };

      if (!response.ok || !payload.document) {
        setError(payload.error ?? "Unable to import the file.");
        return;
      }

      router.push(`/documents/${payload.document.id}`);
      router.refresh();
    } catch {
      setError("Unable to import the file.");
    } finally {
      setPending(null);
      if (fileInput.current) {
        fileInput.current.value = "";
      }
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 p-4">
      <div>
        <p className="text-sm font-medium text-[#1a73e8]">CollabDocs</p>
        <p className="text-lg font-semibold">Documents</p>
      </div>

      <div className="grid gap-2">
        <Button type="button" onClick={createDocument} disabled={pending !== null}>
          <FilePlus />
          {pending === "create" ? "Creating..." : "New document"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInput.current?.click()}
          disabled={pending !== null}
        >
          <Upload />
          {pending === "import" ? "Importing..." : "Import file"}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept=".txt,.md,text/plain,text/markdown"
          className="sr-only"
          aria-label="Import a text or Markdown file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              void importFile(file);
            }
          }}
        />
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <nav className="grid gap-1" aria-label="Document views">
        <Link
          href="/?view=mine"
          className={`rounded-lg px-3 py-2 text-sm ${view === "mine" ? "bg-[#e8f0fe] font-medium text-[#174ea6]" : "hover:bg-muted"}`}
          aria-current={view === "mine" ? "page" : undefined}
        >
          My Documents
        </Link>
        <Link
          href="/?view=shared"
          className={`rounded-lg px-3 py-2 text-sm ${view === "shared" ? "bg-[#e8f0fe] font-medium text-[#174ea6]" : "hover:bg-muted"}`}
          aria-current={view === "shared" ? "page" : undefined}
        >
          Shared with me
        </Link>
      </nav>
    </div>
  );
}
