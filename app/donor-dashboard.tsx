"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DonationRequestsTable } from "@/components/dashboard/donation-requests-table";
import type { DonationRequest } from "@/components/dashboard/donation-request-types";
import { ApiError, api } from "@/lib/api";
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Droplet,
  FileHeart,
  LoaderCircle,
  Plus,
} from "lucide-react";

interface DonorProfileResponse {
  profile: {
    availability?: boolean;
    eligibility?: boolean;
    lastDonationDate?: string | null;
  } | null;
}

function RequestTableSkeleton() {
  return (
    <div className="space-y-3 p-5" aria-label="Loading donation requests" aria-busy="true">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-100" />
      ))}
    </div>
  );
}

export function DonorDashboardOverview() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [profile, setProfile] = useState<DonorProfileResponse["profile"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [requestsResponse, profileResponse] = await Promise.all([
        api.getProtected<DonationRequest[]>("/donation-requests", { page: 1, limit: 3 }),
        api.getProtected<DonorProfileResponse>("/users/me"),
      ]);
      if (!requestsResponse.data || !profileResponse.data) {
        throw new Error("The dashboard response was incomplete. Please try again.");
      }
      setRequests(requestsResponse.data);
      setProfile(profileResponse.data.profile);
    } catch (loadError) {
      const message = loadError instanceof ApiError
        ? loadError.message
        : loadError instanceof Error
          ? loadError.message
          : "Unable to load your dashboard.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, reloadKey]);

  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";
  const activeDonor = user?.status === "active";

  return (
    <DashboardLayout title="Overview">
      <section className="mb-7 overflow-hidden rounded-2xl bg-[#172B43] p-5 text-white sm:p-7 lg:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-white/65">Your donor dashboard</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-[30px]">Welcome back, {firstName}</h2>
            <p className="mt-2 text-sm leading-6 text-white/70 sm:text-base">Every donation is a chance to save a life.</p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
              <span className={`size-2 rounded-full ${activeDonor ? "bg-emerald-400" : "bg-amber-300"}`} aria-hidden="true" />
              {activeDonor ? "Active donor" : "Donor account"}
            </div>
          </div>
          <div className="flex flex-col items-start gap-4 sm:items-end">
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-full bg-white/15 text-lg font-bold text-white" aria-hidden="true">
                {user?.name?.trim().charAt(0).toUpperCase() || user?.email.charAt(0).toUpperCase() || "D"}
              </span>
              <div>
                <p className="font-semibold">{user?.name || "Blood Donation Application donor"}</p>
                <p className="text-sm text-white/60">{user?.email}</p>
              </div>
            </div>
            <Link
              href="/dashboard/create-donation-request"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#E54855] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ce3947] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Plus className="size-4" aria-hidden="true" />
              Create Donation Request
            </Link>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(23,43,67,0.04)]">
        {(loading || error || requests.length > 0) && (
          <div className="flex flex-col justify-between gap-3 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#E54855]/[0.09] text-[#E54855]">
                <FileHeart className="size-[19px]" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-bold text-[#172B43]">Recent donation requests</h3>
                <p className="mt-0.5 text-sm text-slate-500">Your three most recent requests</p>
              </div>
            </div>
            {!loading && !error && requests.length > 0 && (
              <Link href="/dashboard/my-donation-requests" className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[#C43643] hover:text-[#a82f3a] sm:self-auto">
                View all requests
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        )}

        {loading ? (
          <RequestTableSkeleton />
        ) : error ? (
          <div className="mx-5 mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-4 sm:mx-6" role="alert">
            <div className="flex items-start gap-3">
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-red-800">Could not load donation requests</p>
                <p className="mt-1 text-sm text-red-700">{error}</p>
              </div>
              <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-red-800 hover:bg-red-100">Retry</button>
            </div>
          </div>
        ) : requests.length === 0 ? (
          <div className="mx-5 mb-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-5 py-10 text-center sm:mx-6">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#E54855]/[0.09] text-[#E54855]">
              <Droplet className="size-7" aria-hidden="true" />
            </span>
            <h4 className="mt-4 text-lg font-bold text-[#172B43]">No donation requests yet</h4>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Start your journey by creating your first donation request.</p>
            <Link
              href="/dashboard/create-donation-request"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#E54855] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ce3947]"
            >
              <Plus className="size-4" aria-hidden="true" />
              Create Donation Request
            </Link>
          </div>
        ) : (
          <>
            <DonationRequestsTable
              requests={requests}
              onRequestsChange={setRequests}
              currentDonor={{ name: user?.name, email: user?.email }}
            />
            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-xs text-slate-500">Showing your latest {requests.length} {requests.length === 1 ? "request" : "requests"}</p>
              <Link href="/dashboard/my-donation-requests" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-[#172B43] transition-colors hover:border-slate-300 hover:bg-slate-50">
                View My All Requests
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </section>

      {profile && (
        <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
          <CheckCircle2 className={`size-4 ${profile.eligibility && profile.availability ? "text-emerald-600" : "text-slate-400"}`} aria-hidden="true" />
          <span>
            Donation availability: {profile.availability ? "Available" : "Not available"}
            {profile.lastDonationDate ? ` · Last donation ${new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(profile.lastDonationDate))}` : ""}
          </span>
        </div>
      )}
      {loading && <LoaderCircle className="sr-only animate-spin" aria-hidden="true" />}
    </DashboardLayout>
  );
}
