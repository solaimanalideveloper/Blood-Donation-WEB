"use client";

import { useAuth } from "@/hooks/useAuth";
import { DonorProfilePage } from "@/app/donor-profile";
import { VolunteerProfilePage } from "@/app/volunteer-profile";

export default function DonorProfileRoute() {
  const { user } = useAuth();
  return user?.role === "volunteer" ? <VolunteerProfilePage /> : <DonorProfilePage />;
}
