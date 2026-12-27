"use client";

import { MyDonationRequestsTable } from "@/app/donation-requests-my";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";

export default function MyDonationRequestsRoute() {
  return (
    <ProtectedRoute allowedRoles={["donor"]}>
      <MyDonationRequestsTable />
    </ProtectedRoute>
  );
}
