"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { ApiError, api } from "./api";

export type UserRole = "donor" | "recipient" | "hospital" | "admin" | "volunteer";

export interface User {
  id: string;
  email: string;
  name?: string | null;
  avatarUrl?: string | null;
  role: UserRole;
  status?: "active" | "blocked";
}

export interface AuthState {
  isLoading: boolean;
  user: User | null;
  isAuthenticated: boolean;
  role: UserRole | null;
  authError: string | null;
  authCheckFailed: boolean;
  refresh: () => Promise<User | null>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authCheckFailed, setAuthCheckFailed] = useState(false);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setAuthError(null);
    setAuthCheckFailed(false);
    try {
      api.setAccessToken(null);
      await api.refreshAccessToken();
      const response = await api.getWithBearer<User>("/auth/me");
      const currentUser = response.data ?? null;
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      api.setAccessToken(null);
      setUser(null);
      if (error instanceof ApiError && error.status !== 401 && error.status !== 403) {
        setAuthError(error.message);
        setAuthCheckFailed(true);
      } else if (!(error instanceof ApiError)) {
        setAuthError("Unable to verify your session. Please try again.");
        setAuthCheckFailed(true);
      } else if (error.status === 403) {
        setAuthError("This account cannot access the application.");
      }
      return null;
    } finally {
      setIsLoading(false);
      api.completeAuthInitialization();
    }
  }, []);

  const handleAuthFailure = useCallback(() => {
    setUser(null);
    setAuthError(null);
    router.replace("/login");
  }, [router]);

  useEffect(() => {
    api.setAuthFailureHandler(handleAuthFailure);
    void refresh();
    return () => api.setAuthFailureHandler(null);
  }, [handleAuthFailure, refresh]);

  const signOut = useCallback(async () => {
    api.setAccessToken(null);
    try {
      await api.post<void>("/auth/sign-out");
      toast.success("Signed out successfully.");
    } finally {
      setUser(null);
      setAuthError(null);
      router.replace("/login");
    }
  }, [router]);

  const value = useMemo<AuthState>(
    () => ({
      isLoading,
      user,
      isAuthenticated: user !== null,
      role: user?.role ?? null,
      authError,
      authCheckFailed,
      refresh,
      signOut,
    }),
    [authCheckFailed, authError, isLoading, refresh, signOut, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
