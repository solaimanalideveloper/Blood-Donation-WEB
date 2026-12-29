"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, CircleDollarSign, ExternalLink, LoaderCircle, Plus, X } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ApiError, type ApiMeta } from "@/lib/api";
import {
  createFundingPledge,
  getFundingHistory,
  getFundableDonationRequests,
  type FundingPledge,
  type FundingRecord,
  type FundingStatus,
  type FundableDonationRequest,
} from "@/lib/funding";
import { createCheckoutSession } from "@/lib/payments";
import { useAuth } from "@/hooks/useAuth";

const pageSize = 10;

const statusClass: Record<FundingStatus, string> = {
  pledged: "bg-amber-50 text-amber-800 ring-amber-200",
  paid: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  refunded: "bg-slate-100 text-slate-600 ring-slate-200",
  partially_refunded: "bg-orange-50 text-orange-800 ring-orange-200",
  failed: "bg-red-50 text-red-700 ring-red-200",
};

export function FundingHistory() {
  const { user } = useAuth();
  const [records, setRecords] = useState<FundingRecord[]>([]);
  const [meta, setMeta] = useState<ApiMeta | null>(null);
  const [status, setStatus] = useState<"" | FundingStatus>("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [giveFundOpen, setGiveFundOpen] = useState(false);
  const [requests, setRequests] = useState<FundableDonationRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsError, setRequestsError] = useState<string | null>(null);
  const [requestsRetryKey, setRequestsRetryKey] = useState(0);
  const [requestId, setRequestId] = useState("");
  const [amount, setAmount] = useState("");
  const [pledge, setPledge] = useState<FundingPledge | null>(null);
  const [pledgeLoading, setPledgeLoading] = useState(false);
  const [pledgeError, setPledgeError] = useState<string | null>(null);
  const [checkoutLoadingId, setCheckoutLoadingId] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutErrorFundingId, setCheckoutErrorFundingId] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getFundingHistory({
        page,
        limit: pageSize,
        status: status || undefined,
      });
      setRecords(response.records);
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

  useEffect(() => {
    if (!giveFundOpen) return;

    let active = true;
    setRequestsLoading(true);
    setRequestsError(null);
    void getFundableDonationRequests()
      .then((availableRequests) => {
        if (active) setRequests(availableRequests);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setRequestsError(
            loadError instanceof Error ? loadError.message : "Unable to load donation requests.",
          );
        }
      })
      .finally(() => {
        if (active) setRequestsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [giveFundOpen, requestsRetryKey]);

  useEffect(() => {
    if (!giveFundOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pledgeLoading) setGiveFundOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [giveFundOpen, pledgeLoading]);

  const openGiveFund = () => {
    setRequestId("");
    setAmount("");
    setPledge(null);
    setPledgeError(null);
    setGiveFundOpen(true);
  };

  const submitPledge = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPledgeError(null);
    setPledgeLoading(true);
    try {
      const created = await createFundingPledge({
        requestId,
        amount: Number(amount),
        currency: "BDT",
      });
      setPledge(created);
      setReloadKey((key) => key + 1);
      await startCheckout(created.id);
    } catch (submitError) {
      setPledgeError(
        submitError instanceof Error ? submitError.message : "Unable to create your funding pledge.",
      );
    } finally {
      setPledgeLoading(false);
    }
  };

  const startCheckout = async (fundingId: string) => {
    setCheckoutError(null);
    setCheckoutErrorFundingId(null);
    setCheckoutLoadingId(fundingId);
    try {
      const session = await createCheckoutSession(fundingId);
      window.location.assign(session.url);
    } catch (checkoutError) {
      setCheckoutError(
        checkoutError instanceof Error ? checkoutError.message : "Unable to start checkout.",
      );
      setCheckoutErrorFundingId(fundingId);
      setCheckoutLoadingId(null);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["donor"]}>
      <DashboardLayout title="Funding">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-slate-500">A transparent record of your contributions.</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#172B43]">Funding history</h2>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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
                <option value="partially_refunded">Partially refunded</option>
                <option value="failed">Failed</option>
              </select>
            </label>
            <button
              type="button"
              onClick={openGiveFund}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#E54855] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#C43643] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E54855]/20"
            >
              <Plus className="size-4" aria-hidden="true" />
              Give Fund
            </button>
          </div>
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
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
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
              <table className="min-w-[760px] w-full text-left text-sm">
                <thead><tr className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3.5 font-semibold">Request</th>
                  <th className="px-5 py-3.5 font-semibold">Funded by</th>
                  <th className="px-5 py-3.5 font-semibold">Amount</th>
                  <th className="px-5 py-3.5 font-semibold">Date</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Details</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((record) => (
                    <tr key={record.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-medium text-[#172B43]">#{record.requestId.slice(-7)}</td>
                      <td className="px-5 py-4 text-slate-600">{user?.name?.trim() || "Your account"}</td>
                      <td className="px-5 py-4 font-semibold text-[#172B43]">{new Intl.NumberFormat("en", { style: "currency", currency: record.currency }).format(record.amount)}</td>
                      <td className="px-5 py-4 text-slate-600">{new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(record.createdAt))}</td>
                      <td className="px-5 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusClass[record.status]}`}>{record.status.replace(/_/g, " ").replace(/^\w/, (letter) => letter.toUpperCase())}</span></td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col items-start gap-2">
                          <Link href={`/donation-requests/${record.requestId}`} className="inline-flex items-center gap-1.5 font-semibold text-[#C43643] hover:text-[#a82f3a]">View request <ExternalLink className="size-3.5" aria-hidden="true" /></Link>
                          {record.status === "pledged" && (
                            <>
                              <button
                                type="button"
                                disabled={checkoutLoadingId !== null}
                                onClick={() => void startCheckout(record.id)}
                                className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-[#E54855] px-3 text-xs font-bold text-white hover:bg-[#C43643] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {checkoutLoadingId === record.id && <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />}
                                {checkoutLoadingId === record.id ? "Opening checkout..." : "Checkout"}
                              </button>
                              {checkoutError && checkoutErrorFundingId === record.id && (
                                <span className="max-w-48 text-xs text-red-700" role="alert">{checkoutError}</span>
                              )}
                            </>
                          )}
                        </div>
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
                <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 disabled:opacity-40">Previous</button>
                <button type="button" disabled={page >= meta.totalPages} onClick={() => setPage((current) => Math.min(meta.totalPages, current + 1))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 disabled:opacity-40">Next</button>
              </div>
            </div>
          )}
        </section>

        {giveFundOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5">
            <button
              type="button"
              aria-label="Close funding form"
              onClick={() => !pledgeLoading && setGiveFundOpen(false)}
              className="absolute inset-0 bg-[#172B43]/55 backdrop-blur-[2px]"
            />
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="give-fund-title"
              className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-3xl sm:p-7"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#C43643]">Make a difference</p>
                  <h2 id="give-fund-title" className="mt-1 text-xl font-bold text-[#172B43]">
                    {pledge ? "Pledge saved" : "Give fund"}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {pledge
                      ? "Your pledge is saved. Retry Stripe Checkout below if it did not open."
                      : "Choose a request to support, enter an amount, then continue to Stripe."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGiveFundOpen(false)}
                  disabled={pledgeLoading}
                  className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-[#172B43] disabled:opacity-50"
                  aria-label="Close"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>

              {pledge ? (
                <div className="mt-6">
                  <div className="flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4" role="status">
                    <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-700" aria-hidden="true" />
                    <div className="text-sm text-emerald-900">
                      <p className="font-semibold">Funding pledge created</p>
                      <p className="mt-1">
                        {new Intl.NumberFormat("en", { style: "currency", currency: pledge.currency }).format(pledge.amount)} · status: {pledge.status}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                    You will enter your payment details on Stripe's secure page. Your card details are not entered or stored here.
                  </div>
                  {checkoutError && checkoutErrorFundingId === pledge.id && (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800" role="alert">
                      {checkoutError}
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={checkoutLoadingId !== null}
                    onClick={() => void startCheckout(pledge.id)}
                    className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E54855] px-4 font-bold text-white transition hover:bg-[#C43643] disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {checkoutLoadingId === pledge.id && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                    {checkoutLoadingId === pledge.id ? "Opening Stripe Checkout..." : "Retry Stripe Checkout"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGiveFundOpen(false)}
                    className="mt-3 min-h-11 w-full rounded-xl border border-slate-200 px-4 font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={submitPledge} className="mt-6 space-y-5">
                  {requestsError && (
                    <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800" role="alert">
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p>{requestsError}</p>
                        <button
                          type="button"
                          onClick={() => setRequestsRetryKey((key) => key + 1)}
                          className="mt-1 font-semibold underline"
                        >
                          Try again
                        </button>
                      </div>
                    </div>
                  )}
                  {pledgeError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800" role="alert">
                      {pledgeError}
                    </div>
                  )}
                  <label className="block text-sm font-semibold text-[#172B43]">
                    Request you want to support
                    <span className="mt-1 block font-normal text-slate-500">
                      Only active requests are listed. Choose the request your contribution should support.
                    </span>
                    <select
                      required
                      value={requestId}
                      onChange={(event) => setRequestId(event.target.value)}
                      disabled={requestsLoading || requests.length === 0}
                      className="mt-2 min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal text-[#172B43] outline-none transition focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10 disabled:bg-slate-50"
                    >
                      <option value="">
                        {requestsLoading ? "Loading active requests..." : "Select an active request"}
                      </option>
                      {requests.map((request) => (
                        <option key={request.id} value={request.id}>
                          {request.bloodGroup} · {request.district}, {request.upazila} · {request.units} unit{request.units === 1 ? "" : "s"} · {request.status === "inprogress" ? "In progress" : "Pending"}
                        </option>
                      ))}
                    </select>
                    {!requestsLoading && !requestsError && requests.length > 0 && (
                      <span className="mt-2 block font-normal text-slate-500" aria-live="polite">
                        {requests.length} active request{requests.length === 1 ? "" : "s"} available.
                      </span>
                    )}
                    {!requestsLoading && !requestsError && requests.length === 0 && (
                      <span className="mt-2 block font-normal text-slate-500">
                        No active donation requests are available right now.{" "}
                        <Link href="/dashboard/create-donation-request" onClick={() => setGiveFundOpen(false)} className="font-semibold text-[#C43643] underline">
                          Create a donation request
                        </Link>
                      </span>
                    )}
                  </label>
                  <label className="block text-sm font-semibold text-[#172B43]">
                    Contribution amount
                    <span className="mt-2 flex min-h-12 items-center rounded-xl border border-slate-200 bg-white px-3.5 focus-within:border-[#E54855] focus-within:ring-4 focus-within:ring-[#E54855]/10">
                      <span className="mr-2 text-sm font-semibold text-slate-400">BDT</span>
                      <input
                        required
                        type="number"
                        inputMode="numeric"
                        min="1"
                        step="1"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        placeholder="Enter whole amount"
                        className="min-w-0 flex-1 border-0 bg-transparent text-sm font-normal text-[#172B43] outline-none placeholder:text-slate-400"
                      />
                    </span>
                    <span className="mt-2 block font-normal text-slate-500">Enter an amount in whole Bangladeshi Taka.</span>
                  </label>
                  <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4">
                    <legend className="px-1 text-sm font-semibold text-[#172B43]">Payer details from your account</legend>
                    <label className="block text-xs font-medium text-slate-600">
                      Name
                      <input
                        readOnly
                        value={user?.name?.trim() || ""}
                        placeholder="Name not set on your profile"
                        className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-[#172B43]"
                      />
                    </label>
                    <label className="block text-xs font-medium text-slate-600">
                      Email
                      <input
                        readOnly
                        type="email"
                        value={user?.email ?? ""}
                        className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-[#172B43]"
                      />
                    </label>
                    <p className="text-xs leading-5 text-slate-500">
                      These details come from your signed-in account. Your email will be prefilled in Stripe Checkout.
                    </p>
                  </fieldset>
                  <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                    Next, Stripe Checkout opens so you can enter your card details and confirm the payment.
                  </div>
                  <button
                    type="submit"
                    disabled={requestsLoading || requests.length === 0 || !requestId || !amount || Number(amount) < 1 || !user?.email || pledgeLoading}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E54855] px-4 font-bold text-white transition hover:bg-[#C43643] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E54855]/20 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {pledgeLoading && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                    {pledgeLoading ? "Saving pledge and opening Stripe..." : "Continue to Stripe Checkout"}
                  </button>
                </form>
              )}
            </section>
          </div>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
