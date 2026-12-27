"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CircleAlert, FileHeart, LoaderCircle, Plus } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { DonationRequestsTable } from "@/components/dashboard/donation-requests-table";
import type { DonationRequest, DonationStatus } from "@/components/dashboard/donation-request-types";
import { ApiError, api, type ApiMeta } from "@/lib/api";

const pageSize = 10;

interface RequestsResponse {
  data: DonationRequest[];
  meta: ApiMeta;
}

export function MyDonationRequestsTable() {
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
      const response = await api.get<DonationRequest[]>("/donation-requests", {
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
    if (updated.length === 0 && page > 1) setPage((current) => current - 1);
    else void loadRequests();
  };

  return (
    <ProtectedRoute allowedRoles={["donor"]}>
      <DashboardLayout title="My Donation Requests">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-slate-500">Keep track of your requests and their progress.</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#172B43]">My donation requests</h2>
          </div>
          <Link
            href="/dashboard/create-donation-request"
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-[#E54855] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ce3947] sm:self-auto"
          >
            <Plus className="size-4" aria-hidden="true" />
            Create request
          </Link>
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(23,43,67,0.04)]">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#E54855]/[0.09] text-[#E54855]">
                <FileHeart className="size-[19px]" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-bold text-[#172B43]">Request history</h3>
                <p className="mt-0.5 text-sm text-slate-500">{meta ? `${meta.total} total ${meta.total === 1 ? "request" : "requests"}` : "Your donation requests"}</p>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
              Status
              <select
                value={status}
                onChange={(event) => {
                  setPage(1);
                  setStatus(event.target.value as "" | DonationStatus);
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#172B43] outline-none focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10"
              >
                <option value="">All statuses</option>
                <option value="pending">Pending</option>
                <option value="inprogress">In Progress</option>
                <option value="done">Done</option>
                <option value="canceled">Canceled</option>
              </select>
            </label>
          </div>

          {loading ? (
            <div className="space-y-3 p-5" aria-label="Loading requests" aria-busy="true">
              <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
              {Array.from({ length: 5 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-100" />)}
            </div>
          ) : error ? (
            <div className="m-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-4" role="alert">
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-red-800">Could not load requests</p>
                <p className="mt-1 text-sm text-red-700">{error}</p>
              </div>
              <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-red-800 hover:bg-red-100">Retry</button>
            </div>
          ) : requests.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <FileHeart className="size-6" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-bold text-[#172B43]">{status ? "No requests match this status" : "No donation requests yet"}</h3>
              <p className="mt-1 text-sm text-slate-500">{status ? "Try another filter or view all of your requests." : "Create your first request to get started."}</p>
              {!status && (
                <Link href="/dashboard/create-donation-request" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#E54855] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#ce3947]">
                  <Plus className="size-4" aria-hidden="true" />
                  Create Donation Request
                </Link>
              )}
            </div>
          ) : (
            <>
              <DonationRequestsTable requests={requests} onRequestsChange={onRequestsChange} />
              {meta && meta.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 sm:px-6">
                  <p className="text-sm text-slate-500">Page {meta.page} of {meta.totalPages}</p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1 || loading}
                      onClick={() => setPage((current) => Math.max(1, current - 1))}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowLeft className="size-4" aria-hidden="true" />
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={page >= meta.totalPages || loading}
                      onClick={() => setPage((current) => Math.min(meta.totalPages, current + 1))}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
        {loading && <LoaderCircle className="sr-only animate-spin" aria-hidden="true" />}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
