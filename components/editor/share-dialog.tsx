"use client";

import { useEffect, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Share = {
  userId: string;
  email: string;
  displayName: string;
};

export function ShareDialog({ documentId }: { documentId: string }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [shares, setShares] = useState<Share[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    let cancelled = false;

    async function load() {
      const response = await fetch(`/api/documents/${documentId}/shares`);
      const payload = (await response.json()) as {
        error?: string;
        shares?: Share[];
      };

      if (cancelled) {
        return;
      }

      if (!response.ok || !payload.shares) {
        setError(payload.error ?? "Unable to load sharing.");
        return;
      }

      setShares(payload.shares);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [documentId, open]);

  async function share(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch(`/api/documents/${documentId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const payload = (await response.json()) as {
        error?: string;
        share?: Share;
      };

      if (!response.ok || !payload.share) {
        setError(payload.error ?? "Unable to share the document.");
        return;
      }

      setShares((current) => [...current, payload.share as Share]);
      setEmail("");
    } catch {
      setError("Unable to share the document.");
    } finally {
      setPending(false);
    }
  }

  async function removeShare(userId: string) {
    const response = await fetch(
      `/api/documents/${documentId}/shares/${userId}`,
      { method: "DELETE" },
    );

    if (!response.ok) {
      const payload = (await response.json()) as { error?: string };
      setError(payload.error ?? "Unable to remove access.");
      return;
    }

    setShares((current) => current.filter((share) => share.userId !== userId));
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button type="button" variant="outline" />}>
        Share
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share document</DialogTitle>
          <DialogDescription>
            Share with a registered user by email. They can read and edit the
            content.
          </DialogDescription>
        </DialogHeader>

        <form className="grid gap-3" onSubmit={share}>
          <div className="grid gap-2">
            <Label htmlFor="share-email">Email</Label>
            <Input
              id="share-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? "Sharing..." : "Share"}
          </Button>
        </form>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <ul className="grid gap-2">
          {shares.length === 0 ? (
            <li className="text-sm text-muted-foreground">Not shared yet.</li>
          ) : (
            shares.map((share) => (
              <li
                key={share.userId}
                className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{share.displayName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {share.email}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => void removeShare(share.userId)}
                >
                  Remove
                </Button>
              </li>
            ))
          )}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
