"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  FileHeart,
  LoaderCircle,
  Plus,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DonationRequestsTable } from "@/components/dashboard/donation-requests-table";
import type {
  DonationRequest,
  DonationStatus,
} from "@/components/dashboard/donation-request-types";
import { ApiError, api, type ApiMeta } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

const pageSize = 10;

const statusFilters: { value: "" | DonationStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "inprogress", label: "In Progress" },
  { value: "done", label: "Done" },
  { value: "canceled", label: "Canceled" },
];

export function MyDonationRequestsTable() {
  const { user } = useAuth();
  const [status, setStatus] = useState<"" | DonationStatus>("");
  const [page, setPage] = useState(1);
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [meta, setMeta] = useState<ApiMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getProtected<DonationRequest[]>("/donation-requests", {
        page,
        limit: pageSize,
        sortBy: "createdAt",
        sortOrder: "desc",
        status: status || undefined,
      });
      if (!response.data || !response.meta) {
        throw new Error("The donation request response was incomplete. Please try again.");
      }
      setRequests(response.data);
      setMeta(response.meta);
    } catch (loadError) {
      setError(
        loadError instanceof ApiError
          ? loadError.message
          : loadError instanceof Error
            ? loadError.message
            : "Unable to load your donation requests.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests, reloadKey]);

  const onRequestsChange = (updated: DonationRequest[]) => {
    setRequests(updated);
    if (updated.length === 0 && page > 1) {
      setPage((current) => current - 1);
    } else {
      void loadRequests();
    }
  };

  const totalPages = Math.max(meta?.totalPages ?? 1, 1);
  const pageNumbers = Array.from(
    { length: Math.min(totalPages, 5) },
    (_, index) => {
      const firstPage = Math.max(1, Math.min(page - 2, totalPages - 4));
      return firstPage + index;
    },
  );
  const emptyDescription = status
    ? `You don't have any ${status === "inprogress" ? "in progress" : status} requests. Try another status filter.`
    : "You haven't created any donation requests yet.";

  return (
    <DashboardLayout title="My Donation Requests">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#172B43] sm:text-[28px]">
              My Donation Requests
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-slate-500">
              Manage, track and update your blood donation requests.
            </p>
          </div>
          <Link
            href="/dashboard/create-donation-request"
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-[#E54855] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ce3947] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E54855] sm:self-auto"
          >
            <Plus className="size-4" aria-hidden="true" />
            Create New Request
          </Link>
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#E5EAF0] bg-white shadow-[0_1px_3px_rgba(23,43,67,0.05)]">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#E54855]/[0.09] text-[#E54855]">
                <FileHeart className="size-[19px]" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-bold text-[#172B43]">Request history</h3>
                <p className="mt-0.5 text-sm text-slate-500">
                  {meta
                    ? `${meta.total} total ${meta.total === 1 ? "request" : "requests"}`
                    : "Your donation requests"}
                </p>
              </div>
            </div>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Filter requests by status"
            >
              {statusFilters.map((filter) => {
                const selected = status === filter.value;
                return (
                  <button
                    key={filter.value || "all"}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setPage(1);
                      setStatus(filter.value);
                    }}
                    className={`min-h-9 rounded-full border px-3.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E54855] ${
                      selected
                        ? "border-[#172B43] bg-[#172B43] text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-5" aria-label="Loading requests" aria-busy="true">
              <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
              {Array.from({ length: 5 }, (_, index) => (
                <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : error ? (
            <div
              className="m-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-4"
              role="alert"
            >
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-red-800">Could not load requests</p>
                <p className="mt-1 text-sm text-red-700">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="rounded-lg px-3 py-1.5 text-sm font-semibold text-red-800 hover:bg-red-100"
              >
                Retry
              </button>
            </div>
          ) : requests.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#E54855]/[0.08] text-[#E54855]">
                <FileHeart className="size-6" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-bold text-[#172B43]">No donation requests found</h3>
              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
                {emptyDescription}
              </p>
              {status ? (
                <button
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setStatus("");
                  }}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#172B43] transition-colors hover:bg-slate-50"
                >
                  View all requests
                </button>
              ) : (
                <Link
                  href="/dashboard/create-donation-request"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#E54855] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ce3947]"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Create Your First Request
                </Link>
              )}
            </div>
          ) : (
            <>
              <DonationRequestsTable
                requests={requests}
                onRequestsChange={onRequestsChange}
                currentDonor={{ name: user?.name, email: user?.email }}
              />
              <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p className="text-sm text-slate-500" aria-live="polite">
                  {meta?.total ?? 0} total {meta?.total === 1 ? "request" : "requests"} · Page{" "}
                  {page} of {totalPages}
                </p>
                <nav aria-label="Donation request pagination" className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Previous</span>
                  </button>
                  {pageNumbers.map((pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      aria-label={`Go to page ${pageNumber}`}
                      aria-current={pageNumber === page ? "page" : undefined}
                      disabled={loading}
                      onClick={() => setPage(pageNumber)}
                      className={`size-9 rounded-lg border text-sm font-semibold transition-colors disabled:cursor-not-allowed ${
                        pageNumber === page
                          ? "border-[#172B43] bg-[#172B43] text-white"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {pageNumber}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={page >= totalPages || loading}
                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                </nav>
              </div>
            </>
          )}
        </section>
        {loading && <LoaderCircle className="sr-only animate-spin" aria-hidden="true" />}
    </DashboardLayout>
  );
}
