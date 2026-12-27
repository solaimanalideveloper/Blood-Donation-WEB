"use client";

import { useCallback, useEffect, useState } from "react";
import { CircleAlert, RefreshCw, UserRound } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

interface VolunteerProfile {
  id: string;
  email: string;
  name: string | null;
  role: string;
  status: string;
}

export function VolunteerProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<VolunteerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<VolunteerProfile>("/users/me");
      if (!response.data) throw new Error("Your profile was not returned by the server.");
      setProfile(response.data);
    } catch (loadError) {
      setError(
        loadError instanceof ApiError || loadError instanceof Error
          ? loadError.message
          : "Unable to load your profile.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile, reloadKey]);

  return (
    <ProtectedRoute allowedRoles={["volunteer"]}>
      <DashboardLayout title="My Profile">
        <section className="max-w-3xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(23,43,67,0.04)]">
          <div className="flex items-center gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
            <span className="flex size-14 items-center justify-center rounded-full bg-[#172B43] text-white">
              <UserRound className="size-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-[#172B43]">My Profile</h2>
              <p className="mt-1 text-sm text-slate-500">Your LifeDrop volunteer account details</p>
            </div>
          </div>
          {loading && !profile ? (
            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-7" aria-label="Loading profile" aria-busy="true">
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : error && !profile ? (
            <div className="m-5 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:m-7 sm:flex-row sm:items-center" role="alert">
              <CircleAlert className="size-5 shrink-0 text-red-700" aria-hidden="true" />
              <p className="flex-1 text-sm text-red-800">{error}</p>
              <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="inline-flex min-h-10 items-center gap-2 self-start rounded-lg bg-white px-3 text-sm font-semibold text-red-800">
                <RefreshCw className="size-4" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : profile ? (
            <dl className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
              <div>
                <dt className="text-sm font-medium text-slate-500">Full name</dt>
                <dd className="mt-1 font-semibold text-[#172B43]">{profile.name || user?.name || "Not provided"}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-slate-500">Email address</dt>
                <dd className="mt-1 break-all font-semibold text-[#172B43]">{profile.email || user?.email}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-slate-500">Account type</dt>
                <dd className="mt-1 font-semibold capitalize text-[#172B43]">{profile.role}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-slate-500">Account status</dt>
                <dd className="mt-1 font-semibold capitalize text-[#172B43]">{profile.status}</dd>
              </div>
            </dl>
          ) : null}
        </section>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
