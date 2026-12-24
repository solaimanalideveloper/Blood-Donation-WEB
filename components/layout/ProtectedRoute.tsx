"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth, UserRole } from "../../hooks/useAuth";

interface ProtectedRouteProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  // Optional: restrict to specific roles
  allowedRoles?: UserRole[];
  denyRoles?: UserRole[];
}

interface ProtectedRouteState {
  isLoading: boolean;
  isAuthenticated: boolean;
  role: string | null;
}

export function ProtectedRoute({ children, fallback, allowedRoles, denyRoles }: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  allowedRoles?: string[];
  denyRoles?: string[];
}) {
  const { isLoading, isAuthenticated, role, signOut } = useAuth();
  const router = useRouter();
  const [hasCheckedRole, setHasCheckedRole] = useState(false);

  useEffect(() => {
    // Check role-based access after auth state is loaded
    useEffect(() => {
      setHasCheckedRole(true);
      
      // If denyRoles is set and user has one of those roles, redirect to login
      if (denyRoles && role && denyRoles.includes(role as UserRole)) {
        signOut();
        return;
      }
      
      // If allowedRoles is set and user's role is not in the list, redirect
      if (allowedRoles && role && !allowedRoles.includes(role as UserRole)) {
        // Redirect to appropriate page based on role
        const roleMap: Record<UserRole, string> = {
          donor: "/donor/dashboard",
          recipient: "/recipient/dashboard",
          hospital: "/hospital/dashboard",
          admin: "/admin/dashboard",
          volunteer: "/volunteer/dashboard",
        };
        router.replace(roleMap[role as UserRole] || "/login");
        return;
      }
      
      // If user doesn't match allowed/deny rules and neither is set,
      // just ensure they're authenticated
      if (!allowedRoles && !denyRoles && !isAuthenticated) {
        router.replace("/login");
      }
    }, [role, isAuthenticated, denyRoles, allowedRoles, signOut, router]);
  }, [role, isAuthenticated, denyRoles, allowedRoles, signOut, router]);

  // During initial loading, show fallback or neutral state
  if (isLoading && !hasCheckedRole) {
    return fallback ?? <div className="min-h-screen p-8">Loading...</div>;
  }

  // If not authenticated after checking, redirect to login
  if (!isAuthenticated && hasCheckedRole) {
    router.replace("/login");
    return null;
  }

  // If user has a denied role, show login
  if (denyRoles && role && denyRoles.includes(role as UserRole)) {
    return fallback ?? <div className="p-8">Access denied.</div>;
  }

  // If allowedRoles is set and role doesn't match, redirect
  if (allowedRoles && role && !allowedRoles.includes(role as UserRole)) {
    const roleMap: Record<UserRole, string> = {
      donor: "/donor/dashboard",
      recipient: "/recipient/dashboard",
      hospital: "/hospital/dashboard",
      admin: "/admin/dashboard",
          volunteer: "/volunteer/dashboard",
    };
    router.replace(roleMap[role as UserRole] || "/login");
    return null;
  }

  // Default protected page content
  return <div className="p-4">{children}</div>;
}