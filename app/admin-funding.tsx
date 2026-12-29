"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CircleDollarSign, LoaderCircle } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ApiError, type ApiMeta } from "@/lib/api";
import {
  getFundingHistory,
  type FundingRecord,
  type FundingStatus,
} from "@/lib/funding";

const pageSize = 10;

const fundingStatusClass: Record<FundingStatus, string> = {
  pledged: "bg-amber-50 text-amber-800 ring-amber-200",
  paid: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  refunded: "bg-slate-100 text-slate-700 ring-slate-200",
  partially_refunded: "bg-orange-50 text-orange-800 ring-orange-200",
  failed: "bg-red-50 text-red-700 ring-red-200",
};

const paymentStatusClass = {
  pending: "bg-amber-50 text-amber-800",
  paid: "bg-emerald-50 text-emerald-800",
  failed: "bg-red-50 text-red-700",
  refunded: "bg-slate-100 text-slate-700",
  partially_refunded: "bg-orange-50 text-orange-800",
};

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/^\w/, (letter) => letter.toUpperCase());
}

function dateLabel(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function amountLabel(record: FundingRecord) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: record.currency,
  }).format(record.amount);
}

export function AdminFundingPage() {
  const [records, setRecords] = useState<FundingRecord[]>([]);
  const [meta, setMeta] = useState<ApiMeta | null>(null);
  const [status, setStatus] = useState<"" | FundingStatus>("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadFunding = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getFundingHistory({
        page,
        limit: pageSize,
        status: status || undefined,
      });
      setRecords(result.records);
      setMeta(result.meta);
    } catch (loadError) {
      setError(
        loadError instanceof ApiError || loadError instanceof Error
          ? loadError.message
          : "Unable to load funding and payment records.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    void loadFunding();
  }, [loadFunding, reloadKey]);

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <DashboardLayout title="Funding & Payments">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-[#C43643]">Admin overview</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#172B43]">
              Donor funding and payments
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Review who paid, the recipient/contact named on the request, and the verified payment status.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Recipient details identify who the request supports; funds are not automatically transferred to them.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Pending means the backend has not received a verified successful-payment event yet. A Stripe redirect alone does not mark a payment as paid.
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
            Funding status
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
              <option value="partially_refunded">Partially refunded</option>
              <option value="failed">Failed</option>
            </select>
          </label>
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#E54855]/[0.09] text-[#C43643]">
              <CircleDollarSign className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-bold text-[#172B43]">Funding records</h3>
              <p className="mt-0.5 text-sm text-slate-500">
                {meta ? `${meta.total} ${meta.total === 1 ? "record" : "records"}` : "All donor contributions"}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-5" aria-label="Loading funding records" aria-busy="true">
              {Array.from({ length: 5 }, (_, index) => (
                <div key={index} className="h-14 animate-pulse rounded-lg bg-slate-100" />
              ))}
              <LoaderCircle className="sr-only animate-spin" aria-hidden="true" />
            </div>
          ) : error ? (
            <div className="m-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4" role="alert">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-red-800">Could not load funding records</p>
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
          ) : records.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <CircleDollarSign className="mx-auto size-9 text-slate-300" aria-hidden="true" />
              <h3 className="mt-3 font-semibold text-[#172B43]">
                {status ? `No ${titleCase(status).toLowerCase()} records` : "No funding records yet"}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                New pledges and verified payments will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-[1120px] w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3.5 font-semibold">Paid by</th>
                    <th className="px-5 py-3.5 font-semibold">Request recipient / contact</th>
                    <th className="px-5 py-3.5 font-semibold">Request supported</th>
                    <th className="px-5 py-3.5 font-semibold">Amount</th>
                    <th className="px-5 py-3.5 font-semibold">Funding</th>
                    <th className="px-5 py-3.5 font-semibold">Stripe payment</th>
                    <th className="px-5 py-3.5 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((record) => (
                    <tr key={record.id} className="align-top hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#172B43]">{record.payer?.name || "Payer"}</p>
                        <p className="mt-1 text-xs text-slate-500">{record.payer?.email || `Account #${record.payerId.slice(-6)}`}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#172B43]">
                          {record.recipient?.name || "Not specified on request"}
                        </p>
                        {record.recipient?.email && (
                          <p className="mt-1 text-xs text-slate-500">{record.recipient.email}</p>
                        )}
                        {record.recipient?.phone && (
                          <p className="mt-1 text-xs text-slate-500">{record.recipient.phone}</p>
                        )}
                        {!record.recipient?.email && !record.recipient?.phone && (
                          <p className="mt-1 text-xs text-slate-400">No contact details recorded</p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        {record.request ? (
                          <>
                            <p className="font-semibold text-[#172B43]">
                              {record.request.bloodGroup} · {record.request.units} unit{record.request.units === 1 ? "" : "s"}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {record.request.upazila}, {record.request.district}
                            </p>
                            {record.hospital?.name && (
                              <p className="mt-1 text-xs font-medium text-slate-600">
                                {record.hospital.name}
                              </p>
                            )}
                            {(record.hospital?.phone || record.hospital?.email) && (
                              <p className="mt-1 text-xs text-slate-500">
                                {[record.hospital.phone, record.hospital.email].filter(Boolean).join(" · ")}
                              </p>
                            )}
                          </>
                        ) : (
                          <span className="text-slate-500">Request #{record.requestId.slice(-6)}</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#172B43]">
                        {amountLabel(record)}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${fundingStatusClass[record.status]}`}>
                          {titleCase(record.status)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {record.payment ? (
                          <>
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${paymentStatusClass[record.payment.status]}`}>
                              {titleCase(record.payment.status)}
                            </span>
                            {record.payment.status === "pending" && (
                              <span className="mt-1 block text-xs text-slate-500">Awaiting verification</span>
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-slate-500">Not started</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {dateLabel(record.payment?.verifiedAt ?? record.createdAt)}
                        {record.payment?.verifiedAt && (
                          <span className="mt-1 block text-xs text-emerald-700">Webhook verified</span>
                        )}
                      </td>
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
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((current) => Math.min(meta.totalPages, current + 1))}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
