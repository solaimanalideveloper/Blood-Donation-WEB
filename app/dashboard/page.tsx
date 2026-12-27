"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { DonorDashboardOverview } from "@/app/donor-dashboard";
import { VolunteerDashboard } from "@/app/volunteer-dashboard";

export default function DashboardRoute() {
  const { isLoading, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user?.role === "admin") {
      router.replace("/dashboard/admin");
    }
  }, [isLoading, router, user?.role]);

  if (isLoading || user?.role === "admin") {
    return <div className="min-h-screen bg-[#F5F7FA] p-8 text-slate-600">Opening your dashboard...</div>;
  }

  return (
    <ProtectedRoute>
      {user?.role === "donor" ? (
        <DonorDashboardOverview />
      ) : user?.role === "volunteer" ? (
        <VolunteerDashboard />
      ) : (
        <DashboardLayout title="Overview">
          <section className="mx-auto max-w-5xl">
            <h2 className="text-2xl font-semibold text-[#172B43]">
              Welcome{user?.name ? `, ${user.name}` : ""}
            </h2>
            <p className="mt-2 text-slate-600">
              Signed in as {user?.role}. Choose where you would like to go next.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <Link
                href="/donation-requests"
                className="rounded-xl border border-slate-200 bg-white p-5 font-medium text-[#172B43] transition hover:border-[#E54855]/40"
              >
                Browse donation requests
              </Link>
              <Link
                href="/search-donors"
                className="rounded-xl border border-slate-200 bg-white p-5 font-medium text-[#172B43] transition hover:border-[#E54855]/40"
              >
                Search for donors
              </Link>
            </div>
          </section>
        </DashboardLayout>
      )}
    </ProtectedRoute>
  );
}
