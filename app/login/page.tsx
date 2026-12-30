import { Suspense } from "react";

import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-[#f8f9fa] px-4 py-10">
      <div className="flex w-full max-w-md flex-col items-center gap-6">
        <div className="text-center">
          <p className="text-sm font-medium tracking-wide text-[#1a73e8]">
            CollabDocs
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Lightweight collaborative documents
          </h1>
        </div>
        <Suspense
          fallback={
            <div className="w-full rounded-xl bg-white p-6 text-sm text-muted-foreground ring-1 ring-foreground/10">
              Loading sign-in form...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
