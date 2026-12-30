"use client";

import { EditorContent, useEditor, type Content } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState } from "react";

import { EditorToolbar } from "@/components/editor/editor-toolbar";
import { ShareDialog } from "@/components/editor/share-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import type { Json } from "@/types/models";

type SaveStatus = "saved" | "saving" | "error";

type EditorDocument = {
  id: string;
  title: string;
  content: Json;
  role: "owner" | "editor";
  updatedAt: string;
};

export function DocumentEditor({ document }: { document: EditorDocument }) {
  const [title, setTitle] = useState(document.title);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef(document.title);
  const contentRef = useRef(document.content);
  const updatedAtRef = useRef(document.updatedAt);
  const saveVersionRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const canRename = document.role === "owner";

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
    ],
    content: document.content as Content,
    editorProps: {
      attributes: {
        class:
          "min-h-[70vh] px-6 py-8 outline-none sm:px-16 prose prose-neutral max-w-none",
        "aria-label": "Document content",
      },
    },
    onUpdate: ({ editor: current }) => {
      contentRef.current = current.getJSON() as Json;
      scheduleSave();
    },
  });

  function scheduleSave() {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      void save();
    }, 800);
  }

  async function save() {
    const version = ++saveVersionRef.current;
    const snapshot = {
      title: titleRef.current,
      content: contentRef.current,
      baseUpdatedAt: updatedAtRef.current,
    };

    setStatus("saving");
    setError(null);

    try {
      const response = await fetch(`/api/documents/${document.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: canRename ? snapshot.title : undefined,
          content: snapshot.content,
          baseUpdatedAt: snapshot.baseUpdatedAt,
        }),
      });
      const payload = (await response.json()) as {
        error?: string;
        document?: { updatedAt: string };
      };

      if (version !== saveVersionRef.current) {
        return;
      }

      if (!response.ok || !payload.document) {
        setStatus("error");
        setError(payload.error ?? "Unable to save the document.");
        return;
      }

      updatedAtRef.current = payload.document.updatedAt;

      const changedSinceRequest =
        titleRef.current !== snapshot.title ||
        JSON.stringify(contentRef.current) !== JSON.stringify(snapshot.content);

      if (changedSinceRequest) {
        scheduleSave();
        return;
      }

      setStatus("saved");
    } catch {
      if (version === saveVersionRef.current) {
        setStatus("error");
        setError("Unable to save the document.");
      }
    }
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const statusLabel =
    status === "saving" ? "Saving" : status === "error" ? "Save failed" : "Saved";

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex flex-col gap-3 border-b bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          {canRename ? (
            <Input
              aria-label="Document title"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                titleRef.current = event.target.value;
                scheduleSave();
              }}
              className="h-10 border-transparent bg-transparent px-2 text-xl font-semibold shadow-none focus-visible:border-ring"
            />
          ) : (
            <h1 className="px-2 text-xl font-semibold">{title}</h1>
          )}
        </div>
        <div className="flex items-center gap-3">
          <p
            className={`text-sm ${status === "error" ? "text-destructive" : "text-muted-foreground"}`}
            role="status"
            aria-live="polite"
          >
            {statusLabel}
          </p>
          {canRename ? <ShareDialog documentId={document.id} /> : null}
        </div>
      </div>
      <EditorToolbar editor={editor} />
      {error ? (
        <div className="px-4 pt-3">
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      ) : null}
      <div className="mx-auto w-full max-w-4xl flex-1 py-6">
        <div className="min-h-[70vh] bg-white shadow-sm ring-1 ring-foreground/10">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
