"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { cn } from "@/lib/utils";
import { registerSchema, type RegisterValues } from "@/lib/validation";
import { useAuthStore } from "@/stores";
import { PasswordInput, passwordStrength } from "./password-input";

const ROLES = ["Hospital Administrator", "Doctor", "Nurse", "Receptionist", "Billing Officer"];

export function RegisterForm() {
  const router = useRouter();
  const registerAccount = useAuthStore((s) => s.register);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", role: ROLES[0], password: "", confirmPassword: "", terms: false },
  });
  const password = useWatch({ control, name: "password" });
  const strength = passwordStrength(password ?? "");

  const mutation = useSimulatedAction<RegisterValues>({
    action: (v) => {
      const result = registerAccount({ fullName: v.fullName, email: v.email, password: v.password, role: v.role });
      if (!result.ok) throw new Error(result.error);
    },
    success: "Account created. Welcome to MediCore!",
    onDone: () => router.replace("/dashboard"),
  });

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight text-fg">Create account</h1>
      <p className="mt-2 text-sm text-muted">Set up a local demo profile — nothing leaves your browser.</p>

      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="mt-8 space-y-4" noValidate>
        <Input label="Full name" autoComplete="name" placeholder="Dr. Jane Doe" leading={<User className="size-4" />} error={errors.fullName?.message} {...register("fullName")} />
        <Input label="Email address" type="email" autoComplete="email" placeholder="you@hospital.com" leading={<Mail className="size-4" />} error={errors.email?.message} {...register("email")} />
        <Select label="Role" error={errors.role?.message} {...register("role")}>
          {ROLES.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </Select>
        <div>
          <PasswordInput label="Password" autoComplete="new-password" placeholder="Min 8 chars, 1 uppercase, 1 number" error={errors.password?.message} {...register("password")} />
          {password && (
            <div className="mt-2 flex items-center gap-2" aria-live="polite">
              <div className="flex flex-1 gap-1">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className={cn("h-1.5 flex-1 rounded-full bg-elevated", strength.score >= i && (strength.score <= 1 ? "bg-danger" : strength.score === 2 ? "bg-warning" : "bg-success"))} />
                ))}
              </div>
              <span className="w-16 text-right text-xs text-muted">{strength.label}</span>
            </div>
          )}
        </div>
        <PasswordInput label="Confirm password" autoComplete="new-password" placeholder="Re-enter your password" error={errors.confirmPassword?.message} {...register("confirmPassword")} />
        <div>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-muted">
            <input type="checkbox" className="mt-0.5 size-4 rounded border-line accent-primary" {...register("terms")} />
            <span>I understand this is a simulated portfolio application using fictional data.</span>
          </label>
          {errors.terms && <p role="alert" className="mt-1 text-xs text-ink-danger">{errors.terms.message}</p>}
        </div>
        <Button type="submit" size="lg" className="w-full" loading={mutation.isPending}>
          Create account
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-ink-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
