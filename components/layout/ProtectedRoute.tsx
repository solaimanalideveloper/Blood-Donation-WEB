"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth, type UserRole } from "../../hooks/useAuth";

export function ProtectedRoute({
  children,
  fallback,
  allowedRoles,
  denyRoles,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  allowedRoles?: UserRole[];
  denyRoles?: UserRole[];
}) {
  const { isLoading, isAuthenticated, role, authError, authCheckFailed, refresh } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading || authCheckFailed) return;
    if (!isAuthenticated) {
      router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    if (
      role &&
      ((allowedRoles && !allowedRoles.includes(role)) ||
        (denyRoles && denyRoles.includes(role)))
    ) {
      router.replace("/dashboard");
    }
  }, [allowedRoles, authCheckFailed, denyRoles, isAuthenticated, isLoading, pathname, role, router]);

  if (isLoading) {
    return fallback ?? <div className="min-h-screen p-8">Loading your session...</div>;
  }
  if (authCheckFailed) {
    return (
      fallback ?? (
        <div className="mx-auto max-w-xl p-8 text-center" role="alert">
          <p className="text-slate-700">{authError ?? "Unable to verify your session."}</p>
          <button onClick={() => void refresh()} className="mt-3 font-medium text-crimson-700 underline">
            Retry
          </button>
        </div>
      )
    );
  }
  if (!isAuthenticated) return null;
  if (
    role &&
    ((allowedRoles && !allowedRoles.includes(role)) ||
      (denyRoles && denyRoles.includes(role)))
  ) {
    return fallback ?? null;
  }

  return <>{children}</>;
}