"use client";

import { AdminDashboard } from "@/app/admin-dashboard";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";

export default function AdminDashboardRoute() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminDashboard />
    </ProtectedRoute>
  );
}
