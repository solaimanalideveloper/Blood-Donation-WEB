"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimateOnScroll } from "@/components/ui/animate-on-scroll";
import { SectionTitle } from "@/components/ui/section-title";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const paymentStatuses = ["pending", "paid", "failed", "refunded", "partially_refunded"] as const;

type PaymentStatus = typeof paymentStatuses[number];

interface PaymentData {
  _id?: string;
  fundingId?: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  verifiedAt?: Date | null;
  lastWebhookEvent?: string | null;
}

export function PaymentStatusPage() {
  const { isAuthenticated, user, role } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const sessionId = params.get("session_id") || params.get("sessionId") || "";
  const canceled = params.get("canceled") === "true";

  if (!sessionId) {
    router.replace("/funding-history");
    return null;
  }

  const [loading, setLoading] = useState(true);
  const [payment, setPayment] = useState<PaymentData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPayment() {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`/api/v1/payment/${sessionId}`, {
          credentials: "include",
          headers: { "Accept": "application/json" },
        });

        if (!res.ok) {
          const errTxt = await res.text();
          throw new Error(errTxt || "Failed to load payment status");
        }

        const result = await res.json();
        // Type the result data
        const data: PaymentData = result.data || {
          status: "pending",
          amount: 0,
          currency: "BDT",
        };
        setPayment(data);
        setLoading(false);
      } catch (err: any) {
        setError(err.message || "Failed to load payment status");
        setLoading(false);
      }
    }

    fetchPayment();
  }, [sessionId]);

  const getStatusClass = (status: PaymentStatus) => {
    if (status === "paid") return "text-success-600 font-medium";
    if (status === "failed") return "text-crimson-500 font-medium";
    if (status === "refunded") return "text-crimson-400 font-medium";
    return "text-crimson-600 font-medium";
  };

  if (loading) {
    return <div className="min-h-screen p-8">Loading payment status...</div>;
  }

  if (error && !payment) {
    return (
      <div className="min-h-screen bg-crimson-50 rounded-xl p-6 border border-border/50">
        <p className="text-crimson-600 text-sm">
          <svg className="w-5 h-5 mr-2 inline-block align-middle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
          Error: {error}
        </p>
        <a href="/funding-history" className="text-crimson-600 hover:text-crimson-500 transition-colors">
          Back to Funding History
        </a>
      </div>
    );
  }

  // Determine if payment is verified/confirmed
  const isVerified = payment?.status === "paid" && payment?.verifiedAt !== null;
  const isCanceled = payment?.status === "failed" || payment?.status === "refunded";

  return (
    <section className="py-8 bg-white/90 backdrop-blur-md">
      <AnimateOnScroll>
        <SectionTitle title="Payment Status" description="Payment verification result" />
      </AnimateOnScroll>

      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-6 sm:p:8">
          {canceled || isCanceled ? (
            <div>
              <h2 className="text-2xl font-bold crimson-600 mb-4">Payment Canceled</h2>
              <p className="text-lg text-slate-600">
                The payment was canceled or not completed.
              </p>
              <p className="mt-4">
                <a href="/funding-history" className="text-crimson-600 hover:text-crimson-500 transition-colors">
                  Return to Funding History
                </a>
              </p>
            </div>
          ) : payment ? (
            <div>
              <h2 className="text-2xl font-bold crimson-600 mb-4">
                <span className={getStatusClass(payment.status)}>
                  {payment.status.replace(/([A-Z])/g, " $1").trim()}
                </span>
              </h2>

              {/* Verified status display - THIS IS THE KEY: we show backend-verified status */}
              <div className="mb-6">
                <p className="text-sm text-slate-600">
                  <strong>Backend-Verified Status:</strong> <span className={getStatusClass(payment.status)}>
                    {payment.status}
                  </span>
                </p>
                {payment.verifiedAt && (
                  <p className="text-xs text-slate-500">
                    Verified at: {payment.verifiedAt.toLocaleString()}
                  </p>
                )}
              </div>

              {/* Important: Never trust frontend-only payment confirmation */}
              <div className="p-4 bg-crimson-50 rounded border border-border/50 text-crimson-600 text-sm mb-6">
                <p className="mb-0">
                  <strong>Verification Note:</strong> This status is confirmed by the backend
                  after Stripe webhook event verification. Never consider a payment
                  verified based solely on the frontend checkout response.
                </p>
              </div>

              {/* Payment details */}
              <div>
                <p className="text-sm text-slate-600">Amount:</p>
                <p className="font-medium text-crimson-600">
                  {payment.amount} {payment.currency}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-600">Currency:</p>
                <p className="font-medium text-crimson-600">{payment.currency}</p>
              </div>
              {payment.fundingId && (
                <div>
                  <p className="text-sm text-slate-600">Funding ID:</p>
                  <p className="font-medium text-slate-500">{payment.fundingId}</p>
                </div>
              )}
            </div>
          ) : (
            <div>
              <p className="text-crimson-600 text-sm">
                Payment not found. The session may have expired or been processed.
              </p>
              <a href="/funding-history" className="text-crimson-600 hover:text-crimson-500 transition-colors">
                Return to Funding History
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}