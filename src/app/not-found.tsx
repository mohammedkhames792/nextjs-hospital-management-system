import { HeartPulse } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button-styles";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-bg px-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary via-secondary to-accent text-white shadow-xl shadow-primary/30">
        <HeartPulse className="size-8" aria-hidden />
      </span>
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-ink-primary">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg">Page not found</h1>
        <p className="mt-2 max-w-md text-sm text-muted">The page you are looking for doesn&apos;t exist or has been moved.</p>
      </div>
      <Link href="/dashboard" className={buttonClasses({ size: "lg" })}>
        Back to dashboard
      </Link>
    </main>
  );
}
