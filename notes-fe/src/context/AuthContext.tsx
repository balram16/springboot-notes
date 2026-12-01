"use client";

import * as React from "react";
import {
  clearAuthSession,
  getStoredUser,
  saveAuthSession,
} from "@/lib/api";
import type { AuthResponse } from "@/types/api";

interface AuthContextValue {
  user: AuthResponse | null;
  isHydrated: boolean;
  isAdmin: boolean;
  setSession: (auth: AuthResponse) => void;
  logout: () => void;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthResponse | null>(null);
  const [isHydrated, setIsHydrated] = React.useState(false);

  React.useEffect(() => {
    setUser(getStoredUser());
    setIsHydrated(true);
  }, []);

  const setSession = React.useCallback((auth: AuthResponse) => {
    saveAuthSession(auth);
    setUser(auth);
  }, []);

  const logout = React.useCallback(() => {
    clearAuthSession();
    setUser(null);
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      isHydrated,
      isAdmin: user?.role === "ADMIN",
      setSession,
      logout,
    }),
    [user, isHydrated, setSession, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
