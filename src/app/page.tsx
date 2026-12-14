"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { FullScreenLoader } from "@/components/layout/app-shell";
import { useAuthStore, useUIStore } from "@/stores";

export default function HomePage() {
  const router = useRouter();
  const hydrated = useUIStore((s) => s.hydrated);
  const userId = useAuthStore((s) => s.userId);

  useEffect(() => {
    if (hydrated) router.replace(userId ? "/dashboard" : "/login");
  }, [hydrated, userId, router]);

  return <FullScreenLoader />;
}
