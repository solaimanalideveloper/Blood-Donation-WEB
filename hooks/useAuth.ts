"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export type UserRole = "donor" | "recipient" | "hospital" | "admin" | "volunteer";

export interface User {
  id: string;
  email: string;
  role: UserRole;
  status?: "active" | "blocked";
}

export interface AuthState {
  isLoading: boolean;
  user: User | null;
  isAuthenticated: boolean;
  role: UserRole | null;
  signOut: () => Promise<void>;
}

/**
 * useAuth - Session cookie hydration hook
 * 
 * Features:
 * - Hydrates user session from backend via /api/v1/auth/me
 * - Persists across page reloads via cookies (credentials: include)
 * - Detects user role for RBAC
 * - Handles blocked users
 * - Provides signOut functionality
 */
export function useAuth(): AuthState {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const router = useRouter();

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch("/api/v1/auth/me", {
          credentials: "include",
        });

        if (res.ok) {
          const data = await res.json();
          // data could be { data: user } or just user depending on API format
          const userData = data.data ?? data;
          
          if (userData && userData.email) {
            setUser(userData as User);
            // Extract role from user object, default to donor if not set
            const userRole = (userData as User).role || "donor";
            setRole(userRole as UserRole);
            
            // Handle blocked users
            if (userData.status === "blocked") {
              // Blocked user - sign out and redirect
              setUser(null);
              setRole(null);
              router.replace("/login");
            }
          } else {
            setUser(null);
            setRole(null);
          }
        } else {
          // No valid session - clear state
          setUser(null);
          setRole(null);
        }
      } catch (error) {
        console.error("Auth fetch error:", error);
        setUser(null);
        setRole(null);
      } finally {
        setIsLoading(false);
      }
    }

    fetchUser();
  }, [router]);

  // Listen for storage changes to handle tab sessions
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === "better-auth.session" || event.key === "session") {
        // Reload to refresh auth state
        window.location.reload();
      }
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [router]);

  const signOut = async () => {
    try {
      await fetch("/api/v1/auth/sign-out", {
        method: "POST",
        credentials: "include",
      });
      setUser(null);
      setRole(null);
      router.replace("/login");
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };

  return { isLoading, user, isAuthenticated: !!user, role, signOut };
}