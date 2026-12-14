"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/misc";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { DEMO_CREDENTIALS } from "@/lib/mock-data";
import { loginSchema, type LoginValues } from "@/lib/validation";
import { useAuthStore } from "@/stores";
import { PasswordInput } from "./password-input";

export function LoginForm() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "", remember: true } });

  const mutation = useSimulatedAction<LoginValues>({
    action: (values) => {
      const result = login(values.email, values.password, values.remember);
      if (!result.ok) throw new Error(result.error);
    },
    success: "Welcome back! Redirecting to your dashboard…",
    onDone: () => router.replace("/dashboard"),
  });

  const signInWithDemo = () => {
    setValue("email", DEMO_CREDENTIALS.email, { shouldValidate: true });
    setValue("password", DEMO_CREDENTIALS.password, { shouldValidate: true });
    mutation.mutate({ email: DEMO_CREDENTIALS.email, password: DEMO_CREDENTIALS.password, remember: true });
  };

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight text-fg">Sign in</h1>
      <p className="mt-2 text-sm text-muted">Access the hospital administration workspace.</p>

      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="mt-8 space-y-5" noValidate>
        <Input label="Email address" type="email" autoComplete="email" placeholder="you@hospital.com" leading={<Mail className="size-4" />} error={errors.email?.message} {...register("email")} />
        <PasswordInput label="Password" autoComplete="current-password" placeholder="Enter your password" error={errors.password?.message} {...register("password")} />
        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
            <input type="checkbox" className="size-4 rounded border-line accent-primary" {...register("remember")} />
            Remember me
          </label>
          <Link href="/forgot-password" className="text-sm font-medium text-ink-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={mutation.isPending}>
          Sign in
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>

      <Button variant="secondary" size="lg" className="w-full" onClick={signInWithDemo} disabled={mutation.isPending} icon={<Sparkles className="size-4 text-ink-info" />}>
        Continue with demo account
      </Button>
      <div className="mt-4">
        <Notice>
          Demo credentials — <strong>{DEMO_CREDENTIALS.email}</strong> / <strong>{DEMO_CREDENTIALS.password}</strong>
        </Notice>
      </div>

      <p className="mt-8 text-center text-sm text-muted">
        New to MediCore?{" "}
        <Link href="/register" className="font-medium text-ink-primary hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
