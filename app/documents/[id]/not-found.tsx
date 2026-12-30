import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function DocumentNotFound() {
  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center gap-4 bg-[#f8f9fa] px-4 text-center">
      <h1 className="text-xl font-semibold">Document unavailable</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        This document does not exist, or you do not have access to it.
      </p>
      <Button nativeButton={false} render={<Link href="/" />}>
        Back to documents
      </Button>
    </div>
  );
}
