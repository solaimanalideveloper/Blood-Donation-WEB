"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CircleAlert, CircleDollarSign, ExternalLink, LoaderCircle } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ApiError, api, type ApiMeta } from "@/lib/api";

type FundingStatus = "pledged" | "paid" | "refunded" | "failed";

interface FundingRecord {
  id: string;
  requestId: string;
  amount: number;
  currency: string;
  status: FundingStatus;
  createdAt: string;
}

const pageSize = 10;

const statusClass: Record<FundingStatus, string> = {
  pledged: "bg-amber-50 text-amber-800 ring-amber-200",
  paid: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  refunded: "bg-slate-100 text-slate-600 ring-slate-200",
  failed: "bg-red-50 text-red-700 ring-red-200",
};

export function FundingHistory() {
  const [records, setRecords] = useState<FundingRecord[]>([]);
  const [meta, setMeta] = useState<ApiMeta | null>(null);
  const [status, setStatus] = useState<"" | FundingStatus>("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<FundingRecord[]>("/funding", {
        page,
        limit: pageSize,
        sortBy: "createdAt",
        sortOrder: "desc",
        status: status || undefined,
      });
      if (!response.data || !response.meta) {
        throw new Error("The funding history response was incomplete.");
      }
      setRecords(response.data);
      setMeta(response.meta);
    } catch (loadError) {
      setError(
        loadError instanceof ApiError
          ? loadError.message
          : loadError instanceof Error
            ? loadError.message
            : "Unable to load your funding history.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords, reloadKey]);

  return (
    <ProtectedRoute allowedRoles={["donor"]}>
      <DashboardLayout title="Funding">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-slate-500">A transparent record of your contributions.</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#172B43]">Funding history</h2>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
            Status
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as "" | FundingStatus);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#172B43] outline-none focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10"
            >
              <option value="">All statuses</option>
              <option value="pledged">Pledged</option>
              <option value="paid">Paid</option>
              <option value="refunded">Refunded</option>
              <option value="failed">Failed</option>
            </select>
          </label>
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(23,43,67,0.04)]">
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#E54855]/[0.09] text-[#E54855]">
              <CircleDollarSign className="size-[19px]" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-bold text-[#172B43]">Your contributions</h3>
              <p className="mt-0.5 text-sm text-slate-500">{meta ? `${meta.total} ${meta.total === 1 ? "record" : "records"}` : "Funding records associated with your account"}</p>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-5" aria-label="Loading funding records" aria-busy="true">
              {Array.from({ length: 5 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-100" />)}
              <LoaderCircle className="sr-only animate-spin" aria-hidden="true" />
            </div>
          ) : error ? (
            <div className="m-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-4" role="alert">
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
              <div className="flex-1"><p className="text-sm font-semibold text-red-800">Could not load funding history</p><p className="mt-1 text-sm text-red-700">{error}</p></div>
              <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-red-800 hover:bg-red-100">Retry</button>
            </div>
          ) : records.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><CircleDollarSign className="size-6" aria-hidden="true" /></span>
              <h3 className="mt-4 font-bold text-[#172B43]">{status ? "No records for this status" : "No funding records yet"}</h3>
              <p className="mt-1 text-sm text-slate-500">Funding records will appear here when you support a request.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-[700px] w-full text-left text-sm">
                <thead><tr className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3.5 font-semibold">Request</th>
                  <th className="px-5 py-3.5 font-semibold">Amount</th>
                  <th className="px-5 py-3.5 font-semibold">Date</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Details</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((record) => (
                    <tr key={record.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-medium text-[#172B43]">#{record.requestId.slice(-7)}</td>
                      <td className="px-5 py-4 font-semibold text-[#172B43]">{new Intl.NumberFormat("en", { style: "currency", currency: record.currency }).format(record.amount)}</td>
                      <td className="px-5 py-4 text-slate-600">{new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(record.createdAt))}</td>
                      <td className="px-5 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusClass[record.status]}`}>{record.status.charAt(0).toUpperCase() + record.status.slice(1)}</span></td>
                      <td className="px-5 py-4"><Link href={`/donation-requests/${record.requestId}`} className="inline-flex items-center gap-1.5 font-semibold text-[#C43643] hover:text-[#a82f3a]">View request <ExternalLink className="size-3.5" aria-hidden="true" /></Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !error && meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
              <p className="text-sm text-slate-500">Page {meta.page} of {meta.totalPages}</p>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 disabled:opacity-40">Previous</button>
                <button type="button" disabled={page >= meta.totalPages} onClick={() => setPage((current) => Math.min(meta.totalPages, current + 1))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 disabled:opacity-40">Next</button>
              </div>
            </div>
          )}
        </section>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
