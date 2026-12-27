"use client";

import { useAuth } from "@/hooks/useAuth";
import { AdminRequestsPage } from "@/app/admin-requests";
import { VolunteerAllRequests } from "@/app/volunteer-dashboard";

export default function VolunteerRequestsRoute() {
  const { user } = useAuth();
  return user?.role === "admin" ? <AdminRequestsPage /> : <VolunteerAllRequests />;
}
