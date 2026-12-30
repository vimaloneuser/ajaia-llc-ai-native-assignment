"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { useState } from "react";

import { LogoutButton } from "@/components/auth/logout-button";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function AppShell({
  email,
  sidebar,
  children,
}: {
  email: string;
  sidebar: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-full flex-1 bg-[#f8f9fa]">
      <aside className="hidden w-64 shrink-0 border-r bg-white md:flex md:flex-col">
        {sidebar}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b bg-white px-4 py-3">
          <div className="flex items-center gap-2">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="md:hidden"
                    aria-label="Open navigation"
                  />
                }
              >
                <Menu />
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <SheetHeader>
                  <SheetTitle>CollabDocs</SheetTitle>
                </SheetHeader>
                <div onClick={() => setOpen(false)}>{sidebar}</div>
              </SheetContent>
            </Sheet>
            <Link href="/" className="text-sm font-medium text-[#1a73e8]">
              CollabDocs
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <p className="hidden max-w-48 truncate text-sm text-muted-foreground sm:block">
              {email}
            </p>
            <LogoutButton />
          </div>
        </header>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
