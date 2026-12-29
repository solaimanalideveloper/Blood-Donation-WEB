"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

interface DonationRequest {
  id: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  units: number;
  status: "pending" | "inprogress";
  createdAt: string;
}

interface RequestFilters {
  bloodGroup: string;
  district: string;
  upazila: string;
}

const EMPTY_FILTERS: RequestFilters = { bloodGroup: "", district: "", upazila: "" };

export function DonationRequestsPage() {
  const { isAuthenticated } = useAuth();
  const [filters, setFilters] = useState<RequestFilters>(EMPTY_FILTERS);
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = useCallback(async (nextFilters: RequestFilters, nextPage = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.get<DonationRequest[]>("/donation-requests/fundable", {
        bloodGroup: nextFilters.bloodGroup || undefined,
        district: nextFilters.district.trim() || undefined,
        upazila: nextFilters.upazila.trim() || undefined,
        page: nextPage,
        limit: 12,
        sortOrder: "desc",
      });
      if (!response.data || !response.meta) {
        throw new Error("The API returned an incomplete donation request list.");
      }
      setRequests(response.data);
      setPage(response.meta.page);
      setTotalPages(response.meta.totalPages);
      setTotal(response.meta.total);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load requests.");
      setRequests([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests(EMPTY_FILTERS);
  }, [loadRequests]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void loadRequests(filters);
  };

  const content = (
    <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-crimson-700">Community needs</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">Blood Donation Requests</h1>
            <p className="mt-2 text-slate-600">Browse pending and in-progress requests you can support.</p>
          </div>
          {!isAuthenticated && (
            <Link
              href={isAuthenticated ? "/dashboard" : "/login"}
              className="rounded-md bg-crimson-600 px-4 py-2.5 font-medium text-white hover:bg-crimson-700"
            >
              {isAuthenticated ? "Open dashboard" : "Sign in to help"}
            </Link>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="mb-8 grid gap-4 rounded-xl border border-border/70 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <label className="text-sm font-medium text-slate-700">
            Blood group
            <select
              value={filters.bloodGroup}
              onChange={(event) => setFilters({ ...filters, bloodGroup: event.target.value })}
              className="mt-1 block w-full rounded-md border border-border bg-white px-3 py-2"
            >
              <option value="">All blood groups</option>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((group) => (
                <option key={group} value={group}>{group}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">
            District
            <input
              value={filters.district}
              onChange={(event) => setFilters({ ...filters, district: event.target.value })}
              className="mt-1 block w-full rounded-md border border-border px-3 py-2"
              placeholder="Any district"
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Upazila
            <input
              value={filters.upazila}
              onChange={(event) => setFilters({ ...filters, upazila: event.target.value })}
              className="mt-1 block w-full rounded-md border border-border px-3 py-2"
              placeholder="Any upazila"
            />
          </label>
          <button
            type="submit"
            disabled={isLoading}
            className="self-end rounded-md border border-crimson-700 px-4 py-2 font-medium text-crimson-700 hover:bg-crimson-50 disabled:opacity-60"
          >
            Apply filters
          </button>
        </form>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">Active requests</h2>
          {!isLoading && !error && <span className="text-sm text-slate-500">{total} found</span>}
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading requests">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="h-40 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5" role="alert">
            <p className="text-red-800">{error}</p>
            <button
              onClick={() => void loadRequests(filters, page)}
              className="mt-3 font-medium text-red-900 underline"
            >
              Try again
            </button>
          </div>
        ) : requests.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-600">
            No active donation requests match your filters.
          </p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {requests.map((request) => (
                <Link
                  key={request.id}
                  href={`/donation-requests/${request.id}`}
                  className="rounded-xl border border-border/70 bg-white p-5 transition hover:border-crimson-300 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="rounded-full bg-crimson-50 px-3 py-1 text-lg font-bold text-crimson-700">
                      {request.bloodGroup}
                    </span>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      request.status === "inprogress"
                        ? "bg-blue-50 text-blue-800"
                        : "bg-amber-50 text-amber-800"
                    }`}>
                      {request.status === "inprogress" ? "In progress" : "Pending"}
                    </span>
                  </div>
                  <p className="mt-4 font-medium text-slate-800">
                    {request.district}, {request.upazila}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">{request.units} unit(s) needed</p>
                  <p className="mt-3 text-xs text-slate-500">
                    Posted {new Date(request.createdAt).toLocaleDateString()}
                  </p>
                </Link>
              ))}
            </div>
            {totalPages > 1 && (
              <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Request pages">
                <button
                  onClick={() => void loadRequests(filters, page - 1)}
                  disabled={page <= 1 || isLoading}
                  className="rounded border border-border px-3 py-2 disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-sm text-slate-600">Page {page} of {totalPages}</span>
                <button
                  onClick={() => void loadRequests(filters, page + 1)}
                  disabled={page >= totalPages || isLoading}
                  className="rounded border border-border px-3 py-2 disabled:opacity-50"
                >
                  Next
                </button>
              </nav>
            )}
          </>
        )}
    </div>
  );

  return isAuthenticated ? (
    <DashboardLayout title="Donation Requests">{content}</DashboardLayout>
  ) : (
    <main className="min-h-screen bg-white/90 px-4 py-10 sm:px-6 lg:px-8">
      {content}
    </main>
  );
}
