import { useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { buildDemoAccount, DEMO_CREDENTIALS } from "@/lib/mock-data";
import { nextId } from "@/lib/utils";
import type { Account, UserProfile } from "@/types";
import { jsonStorage, registerHydrator } from "./create-entity-store";
import { logActivity } from "./activity-store";

const SESSION_KEY = "hms.session";

interface SessionRecord {
  userId: string;
  remember: boolean;
}

type Result = { ok: true } | { ok: false; error: string };

interface AuthState {
  accounts: Account[];
  userId: string | null;
  /** True once the persisted session has been read on the client. */
  ready: boolean;
  restoreSession: () => void;
  login: (email: string, password: string, remember: boolean) => Result;
  register: (input: { fullName: string; email: string; password: string; role: string }) => Result;
  logout: () => void;
  updateProfile: (patch: Partial<Omit<UserProfile, "id" | "createdAt">>) => void;
  changePassword: (current: string, next: string) => Result;
  emailExists: (email: string) => boolean;
}

function readSession(): SessionRecord | null {
  for (const storage of [() => window.localStorage, () => window.sessionStorage]) {
    try {
      const raw = storage().getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SessionRecord;
        if (parsed && typeof parsed.userId === "string") return parsed;
      }
    } catch {
      /* ignore */
    }
  }
  return null;
}

function writeSession(record: SessionRecord | null): void {
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.sessionStorage.removeItem(SESSION_KEY);
    if (record) (record.remember ? window.localStorage : window.sessionStorage).setItem(SESSION_KEY, JSON.stringify(record));
  } catch {
    /* ignore */
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accounts: [buildDemoAccount()],
      userId: null,
      ready: false,
      restoreSession: () => {
        // Make sure the demo account always exists without touching user data.
        const accounts = get().accounts;
        if (!accounts.some((a) => a.email === DEMO_CREDENTIALS.email)) set({ accounts: [buildDemoAccount(), ...accounts] });
        const session = readSession();
        const valid = session && get().accounts.some((a) => a.id === session.userId);
        set({ userId: valid ? session.userId : null, ready: true });
      },
      login: (email, password, remember) => {
        const account = get().accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
        if (!account) return { ok: false, error: "No account found with that email address." };
        if (account.password !== password) return { ok: false, error: "Incorrect password. Please try again." };
        writeSession({ userId: account.id, remember });
        set({ userId: account.id });
        logActivity(`${account.fullName} signed in`, "auth");
        return { ok: true };
      },
      register: ({ fullName, email, password, role }) => {
        if (get().emailExists(email)) return { ok: false, error: "An account with this email already exists." };
        const account: Account = {
          id: nextId("USR", get().accounts.map((a) => a.id)),
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          phone: "",
          role,
          title: "Hospital Staff",
          avatar: null,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ accounts: [...s.accounts, account], userId: account.id }));
        writeSession({ userId: account.id, remember: true });
        logActivity(`${account.fullName} created an account`, "auth");
        return { ok: true };
      },
      logout: () => {
        writeSession(null);
        set({ userId: null });
      },
      updateProfile: (patch) => {
        const id = get().userId;
        if (!id) return;
        set((s) => ({ accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)) }));
      },
      changePassword: (current, next) => {
        const id = get().userId;
        const account = get().accounts.find((a) => a.id === id);
        if (!account) return { ok: false, error: "You are not signed in." };
        if (account.password !== current) return { ok: false, error: "Current password is incorrect." };
        set((s) => ({ accounts: s.accounts.map((a) => (a.id === id ? { ...a, password: next } : a)) }));
        return { ok: true };
      },
      emailExists: (email) => get().accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase()),
    }),
    {
      name: "hms.accounts",
      version: 1,
      storage: jsonStorage,
      skipHydration: true,
      partialize: (s) => ({ accounts: s.accounts }) as unknown as AuthState,
    },
  ),
);

registerHydrator(async () => {
  await useAuthStore.persist.rehydrate();
  useAuthStore.getState().restoreSession();
});

/** The signed-in user without their password. The result is referentially stable until the account changes. */
export function useCurrentUser(): UserProfile | null {
  const account = useAuthStore((s) => s.accounts.find((a) => a.id === s.userId));
  return useMemo(() => {
    if (!account) return null;
    const { password: _password, ...profile } = account;
    return profile;
  }, [account]);
}
