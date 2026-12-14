"use client";

import { AlertTriangle } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/** Keeps the sidebar and top bar in place when a page throws, instead of replacing the whole app with a blank screen. */
export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Card className="mx-auto mt-10 max-w-lg p-8 text-center">
      <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-danger/15 text-ink-danger">
        <AlertTriangle className="size-7" aria-hidden />
      </span>
      <h1 className="mt-5 text-xl font-semibold text-fg">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted">This page hit an unexpected error. Your data is safe in your browser — try loading the page again.</p>
      <Button className="mt-6" onClick={reset}>
        Try again
      </Button>
    </Card>
  );
}
