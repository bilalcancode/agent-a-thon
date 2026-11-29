"use client";

import { useEffect } from "react";
import { Logo } from "@/components/brand/logo";
import { Button, ButtonLink } from "@/components/ui/button";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <Logo />
      <h1 className="font-display text-4xl">Something went wrong on this page.</h1>
      <p className="max-w-md text-ink-2">
        The recorded runs are always available, and you can try this page again.
      </p>
      <div className="flex gap-3">
        <Button onClick={() => retry()}>Try again</Button>
        <ButtonLink href="/#samples" variant="secondary">
          Watch a recorded run
        </ButtonLink>
      </div>
    </main>
  );
}
