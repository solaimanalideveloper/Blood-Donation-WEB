"use client";

import { useAuth } from "@/hooks/useAuth";
import { DonorProfilePage } from "@/app/donor-profile";
import { VolunteerProfilePage } from "@/app/volunteer-profile";
import { AdminProfilePage } from "@/app/admin-profile";

export default function DonorProfileRoute() {
  const { user } = useAuth();
  return user?.role === "admin"
    ? <AdminProfilePage />
    : user?.role === "volunteer"
      ? <VolunteerProfilePage />
      : <DonorProfilePage />;
}
