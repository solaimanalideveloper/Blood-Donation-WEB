"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, LoaderCircle, RotateCw } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { getPaymentStatus, type PaymentStatusResponse } from "@/lib/payments";

function fundingHistory() {
  window.location.assign("/dashboard/funding");
}

export function PaymentStatusPage() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") ?? searchParams.get("sessionId") ?? "";
  const canceled = searchParams.get("canceled") === "true";
  const fundingId = searchParams.get("fundingId");
  const [payment, setPayment] = useState<PaymentStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (canceled || !sessionId) {
      setLoading(false);
      return;
    }

    let active = true;
    let pollTimer: ReturnType<typeof setTimeout> | undefined;
    let loaded = false;
    let statusChecks = 0;

    const fetchStatus = async () => {
      if (!loaded) setLoading(true);
      try {
        const latest = await getPaymentStatus(sessionId);
        if (!active) return;
        setPayment(latest);
        setError(null);
        loaded = true;
        statusChecks += 1;
        if (latest.status === "pending" && statusChecks < 20) {
          pollTimer = setTimeout(() => void fetchStatus(), 3_000);
        }
      } catch (statusError) {
        if (!active) return;
        setError(
          statusError instanceof Error ? statusError.message : "Unable to load payment status.",
        );
        loaded = true;
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchStatus();
    return () => {
      active = false;
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, [canceled, retryKey, sessionId]);

  const verified = payment?.status === "paid" && payment.verifiedAt !== null;
  const paidAwaitingVerification = payment?.status === "paid" && !payment.verifiedAt;
  const title = canceled
    ? "Checkout canceled"
    : verified
      ? "Payment confirmed"
      : paidAwaitingVerification
        ? "Payment confirmation pending"
      : payment?.status === "failed"
        ? "Payment not completed"
        : payment?.status === "refunded"
          ? "Payment refunded"
          : payment?.status === "partially_refunded"
            ? "Payment partially refunded"
          : "Payment status";

  return (
    <ProtectedRoute allowedRoles={["donor", "recipient", "hospital", "admin"]}>
      <DashboardLayout title="Payment status">
        <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-start gap-4">
            <span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${
              verified ? "bg-emerald-100 text-emerald-700" :
                canceled || payment?.status === "failed" ? "bg-amber-100 text-amber-700" :
                  "bg-slate-100 text-slate-600"
            }`}>
              {loading ? <LoaderCircle className="size-6 animate-spin" aria-hidden="true" /> :
                error ? <AlertCircle className="size-6" aria-hidden="true" /> :
                  verified ? <CheckCircle2 className="size-6" aria-hidden="true" /> :
                    <RotateCw className="size-6" aria-hidden="true" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#C43643]">Funding payment</p>
              <h2 className="mt-1 text-xl font-bold text-[#172B43]">{title}</h2>
              {canceled ? (
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Checkout was canceled. No successful payment is recorded.
                  {fundingId ? ` Your pledge ${fundingId} remains available in funding history.` : ""}
                </p>
              ) : loading && !payment ? (
                <p className="mt-2 text-sm text-slate-600">Retrieving the verified payment status...</p>
              ) : error && !payment ? (
                <div className="mt-3" role="alert">
                  <p className="text-sm text-red-700">{error}</p>
                  <button
                    type="button"
                    onClick={() => setRetryKey((key) => key + 1)}
                    className="mt-2 text-sm font-semibold text-[#C43643] underline"
                  >
                    Retry
                  </button>
                </div>
              ) : !sessionId ? (
                <p className="mt-2 text-sm text-slate-600">
                  No payment session was supplied. Open Checkout from a pledged funding record.
                </p>
              ) : payment ? (
                <>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {verified
                      ? "Stripe has verified this payment and the funding record is updated."
                      : payment.status === "pending" && payment.stripePaymentStatus === "paid"
                        ? "Stripe reports the payment as received. We are waiting for the signed webhook to confirm it."
                        : paidAwaitingVerification
                          ? "The payment is not marked confirmed until the backend records the signed webhook verification."
                        : payment.status === "pending"
                          ? "Payment confirmation is pending. This page checks automatically; refresh manually if it remains pending."
                          : payment.status === "partially_refunded"
                            ? "Part of this payment was refunded."
                            : `The payment status is ${payment.status.replace(/_/g, " ")}.`}
                  </p>
                  {error && <p className="mt-2 text-sm text-amber-800" role="alert">{error}</p>}
                  <dl className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-slate-500">Amount</dt>
                      <dd className="mt-1 font-semibold text-[#172B43]">
                        {new Intl.NumberFormat("en", {
                          style: "currency",
                          currency: payment.currency,
                        }).format(payment.amount)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Verified status</dt>
                      <dd className="mt-1 font-semibold capitalize text-[#172B43]">
                        {paidAwaitingVerification ? "pending verification" : payment.status.replace(/_/g, " ")}
                      </dd>
                    </div>
                    {payment.verifiedAt && (
                      <div className="sm:col-span-2">
                        <dt className="text-slate-500">Verified at</dt>
                        <dd className="mt-1 font-medium text-[#172B43]">
                          {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" })
                            .format(new Date(payment.verifiedAt))}
                        </dd>
                      </div>
                    )}
                  </dl>
                </>
              ) : null}
            </div>
          </div>

          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            {!canceled && payment?.status === "pending" && (
              <button
                type="button"
                onClick={() => setRetryKey((key) => key + 1)}
                disabled={loading}
                className="min-h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Refresh status
              </button>
            )}
            <button
              type="button"
              onClick={fundingHistory}
              className="min-h-11 rounded-xl bg-[#E54855] px-4 text-sm font-bold text-white hover:bg-[#C43643]"
            >
              Return to funding history
            </button>
          </div>
        </section>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
