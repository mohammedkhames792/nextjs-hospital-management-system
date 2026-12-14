"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Moon, RotateCcw, Sun, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { Avatar, Notice, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/modal";
import { PasswordInput } from "@/features/auth/password-input";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { errorMessage, formatDate } from "@/lib/utils";
import { passwordChangeSchema, profileSchema, type PasswordChangeValues, type ProfileValues } from "@/lib/validation";
import { fileToAvatar, resetDemoData } from "@/services/maintenance";
import { useAuthStore, useCurrentUser, useUIStore } from "@/stores";
import type { UserProfile } from "@/types";

function ProfileForm({ user }: { user: UserProfile }) {
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const emailExists = useAuthStore((s) => s.emailExists);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: { fullName: user.fullName, email: user.email, phone: user.phone, role: user.role, title: user.title } });

  // After saving, the stored values become the form baseline so the button state and "dirty" tracking stay correct.
  const mutation = useSimulatedAction<ProfileValues>({ action: (v) => updateProfile(v), success: "Profile updated", onDone: (_, saved) => reset(saved) });

  const submit = (v: ProfileValues) => {
    if (v.email.toLowerCase() !== user.email.toLowerCase() && emailExists(v.email)) {
      setError("email", { message: "Another account already uses this email" });
      return;
    }
    mutation.mutate({ ...v, email: v.email.trim().toLowerCase() });
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2" noValidate>
      <Input label="Full name" required error={errors.fullName?.message} {...register("fullName")} />
      <Input label="Email" type="email" required error={errors.email?.message} {...register("email")} />
      <Input label="Phone" type="tel" error={errors.phone?.message} {...register("phone")} />
      <Input label="Role" required error={errors.role?.message} {...register("role")} />
      <Input wrapperClassName="sm:col-span-2" label="Job title / unit" required error={errors.title?.message} {...register("title")} />
      <div className="sm:col-span-2">
        <Button type="submit" loading={mutation.isPending} disabled={!isDirty}>
          Save profile
        </Button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const changePassword = useAuthStore((s) => s.changePassword);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordChangeValues>({ resolver: zodResolver(passwordChangeSchema), defaultValues: { current: "", next: "", confirm: "" } });

  const mutation = useSimulatedAction<PasswordChangeValues>({
    action: (v) => {
      const r = changePassword(v.current, v.next);
      if (!r.ok) throw new Error(r.error);
    },
    success: "Password changed",
    onDone: () => reset(),
  });

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-4 p-5" noValidate>
      <PasswordInput label="Current password" autoComplete="current-password" error={errors.current?.message} {...register("current")} />
      <PasswordInput label="New password" autoComplete="new-password" error={errors.next?.message} {...register("next")} />
      <PasswordInput label="Confirm new password" autoComplete="new-password" error={errors.confirm?.message} {...register("confirm")} />
      <Button type="submit" variant="secondary" loading={mutation.isPending}>
        Update password
      </Button>
    </form>
  );
}

export function ProfileView() {
  const user = useCurrentUser();
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const theme = useUIStore((s) => s.theme);
  const setTheme = useUIStore((s) => s.setTheme);
  const fileRef = useRef<HTMLInputElement>(null);
  const [resetOpen, setResetOpen] = useState(false);

  if (!user) return null;

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const avatar = await fileToAvatar(file);
      updateProfile({ avatar });
      toast.success("Profile photo updated");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Profile & settings" description="Manage your simulated account, appearance and demo data." />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <div className="flex flex-col items-center p-6 text-center">
            <Avatar name={user.fullName} src={user.avatar} size="xl" />
            <h2 className="mt-4 text-lg font-semibold text-fg">{user.fullName}</h2>
            <p className="text-sm text-muted">{user.role}</p>
            <p className="mt-1 text-xs text-muted">Member since {formatDate(user.createdAt)}</p>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" aria-label="Upload avatar" onChange={(e) => void onFile(e.target.files?.[0])} />
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button variant="secondary" size="sm" icon={<Camera className="size-4" />} onClick={() => fileRef.current?.click()}>
                Upload photo
              </Button>
              {user.avatar && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 className="size-4" />}
                  onClick={() => {
                    updateProfile({ avatar: null });
                    toast.success("Profile photo removed");
                  }}
                >
                  Remove
                </Button>
              )}
            </div>
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Personal details" description="Stored locally in your browser" />
          <ProfileForm key={user.id} user={user} />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Change password" description="Simulated — passwords are stored only in this browser." />
          <PasswordForm />
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Appearance" />
            <div className="flex gap-3 p-5">
              {(["dark", "light"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  aria-pressed={theme === t}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium capitalize transition ${theme === t ? "border-primary bg-primary/15 text-fg" : "border-line text-muted hover:text-fg"}`}
                >
                  {t === "dark" ? <Moon className="size-4" /> : <Sun className="size-4" />} {t}
                </button>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader title="Demo data" description="Restore the original fictional dataset" />
            <div className="space-y-4 p-5">
              <Notice tone="warning">Resetting replaces all patients, doctors, appointments, beds, records, staff and invoices with the initial demo data. Your account is kept.</Notice>
              <Button variant="danger" icon={<RotateCcw className="size-4" />} onClick={() => setResetOpen(true)}>
                Reset demo data
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="Reset all demo data?"
        message="Every change you made to hospital data will be lost and replaced with the original demo dataset."
        confirmLabel="Reset data"
        onConfirm={() => {
          resetDemoData();
          setResetOpen(false);
          toast.success("Demo data restored");
        }}
        onClose={() => setResetOpen(false)}
      />
    </div>
  );
}
