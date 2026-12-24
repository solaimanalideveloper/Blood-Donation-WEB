"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

interface PendingRequest {
  id: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  units: number;
  createdAt: string;
}

export function PendingRequestsPreview() {
  const [requests, setRequests] = useState<PendingRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.get<PendingRequest[]>("/donation-requests", {
        status: "pending",
        page: 1,
        limit: 6,
        sortBy: "createdAt",
        sortOrder: "desc",
      });
      if (!response.data) {
        throw new Error("The API returned an incomplete request list.");
      }
      setRequests(response.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load current requests.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  return (
    <section className="bg-crimson-50/60 px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-crimson-700">Help nearby</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">Recent blood requests</h2>
          </div>
          <Link href="/donation-requests" className="font-medium text-crimson-700 hover:underline">
            View all requests
          </Link>
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading requests">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="h-32 animate-pulse rounded-xl bg-white" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-white p-5" role="alert">
            <p className="text-red-800">Could not load recent requests.</p>
            <button onClick={() => void loadRequests()} className="mt-2 font-medium text-red-900 underline">
              Try again
            </button>
          </div>
        ) : requests.length === 0 ? (
          <p className="rounded-xl border border-dashed border-crimson-200 bg-white p-8 text-center text-slate-600">
            No pending donation requests at the moment.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {requests.map((request) => (
              <Link
                key={request.id}
                href={`/donation-requests/${request.id}`}
                className="rounded-xl border border-border/70 bg-white p-5 transition hover:border-crimson-300 hover:shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xl font-bold text-crimson-700">{request.bloodGroup}</span>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">Pending</span>
                </div>
                <p className="mt-3 font-medium text-slate-800">{request.district}, {request.upazila}</p>
                <p className="mt-1 text-sm text-slate-600">{request.units} unit(s) needed</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
