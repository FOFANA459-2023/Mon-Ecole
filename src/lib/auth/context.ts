import { createContext, useContext } from "react";

import type { Me, MembershipInfo, SessionResponse } from "@/lib/api/types";

/** "signed_out": the person chose to leave, so whoever comes next must not land on their page. */
export type AuthStatus = "loading" | "anonymous" | "signed_out" | "authenticated";
export type LogoutReason = "manual" | "idle" | "expired";

export type AuthContextValue = {
  status: AuthStatus;
  user: Me | null;
  /** The membership for the school currently selected (null until signed in). */
  membership: MembershipInfo | null;
  login: (login: string, password: string) => Promise<Me>;
  logout: (reason?: LogoutReason) => Promise<void>;
  /** Store a fresh session returned by the API (e.g. after a password change). */
  applySession: (session: SessionResponse) => void;
  refreshUser: () => Promise<void>;
  selectSchool: (schoolId: number) => void;
  can: (permission: string) => boolean;
  canAny: (permissions: string[]) => boolean;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

/** Students get their own space: their courses, not the school's management screens. */
export function useIsStudent(): boolean {
  return useAuth().membership?.roles.some((role) => role.key === "student") ?? false;
}

/** Has children at the school. Someone who also works there sees them next to their own pages. */
export function useIsParent(): boolean {
  return useAuth().membership?.roles.some((role) => role.key === "parent") ?? false;
}

/** A parent who does not work at the school: their children are all they see. */
export function useIsParentOnly(): boolean {
  const roles = useAuth().membership?.roles ?? [];
  return roles.length > 0 && roles.every((role) => role.key === "parent");
}
