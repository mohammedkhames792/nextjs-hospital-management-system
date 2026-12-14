"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/misc";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { forgotSchema, type ForgotValues } from "@/lib/validation";

export function ForgotForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema), defaultValues: { email: "" } });

  const mutation = useSimulatedAction<ForgotValues, string>({
    action: (v) => v.email,
    latency: 900,
    success: "Reset instructions sent (simulated)",
    onDone: (email) => setSentTo(email),
  });

  if (sentTo) {
    return (
      <div className="text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-success/15 text-ink-success">
          <CheckCircle2 className="size-8" />
        </span>
        <h1 className="mt-6 text-2xl font-semibold text-fg">Check your inbox</h1>
        <p className="mt-2 text-sm text-muted">
          If an account exists for <strong className="text-fg">{sentTo}</strong>, password reset instructions would be sent. This is a simulation — no email is actually delivered.
        </p>
        <Link href="/login" className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-ink-primary hover:underline">
          <ArrowLeft className="size-4" /> Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight text-fg">Forgot password?</h1>
      <p className="mt-2 text-sm text-muted">Enter your email and we&apos;ll simulate sending a reset link.</p>
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="mt-8 space-y-5" noValidate>
        <Input label="Email address" type="email" autoComplete="email" placeholder="you@hospital.com" leading={<Mail className="size-4" />} error={errors.email?.message} {...register("email")} />
        <Button type="submit" size="lg" className="w-full" loading={mutation.isPending}>
          Send reset link
        </Button>
      </form>
      <div className="mt-4">
        <Notice>No real email is sent. This screen demonstrates the recovery UX only.</Notice>
      </div>
      <Link href="/login" className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-ink-primary hover:underline">
        <ArrowLeft className="size-4" /> Back to sign in
      </Link>
    </div>
  );
}
