"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, LoaderCircle } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { createCheckoutSession } from "@/lib/payments";

export function PaymentCheckoutPage() {
  const searchParams = useSearchParams();
  const fundingId = searchParams.get("fundingId") ?? "";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!fundingId || loading) return;

    setError(null);
    setLoading(true);
    try {
      const session = await createCheckoutSession(fundingId);
      window.location.assign(session.url);
    } catch (checkoutError) {
      setError(
        checkoutError instanceof Error ? checkoutError.message : "Unable to start checkout.",
      );
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["donor", "recipient", "hospital", "admin"]}>
      <DashboardLayout title="Checkout">
        <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-sm font-semibold text-[#C43643]">Secure payment</p>
          <h2 className="mt-1 text-2xl font-bold text-[#172B43]">Continue to Stripe Checkout</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            The amount and currency are loaded and validated from your funding record by the server.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-5">
            <label className="block text-sm font-semibold text-[#172B43]">
              Funding record
              <input
                readOnly
                value={fundingId}
                placeholder="Open Checkout from a pledged funding record"
                className="mt-2 min-h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-sm font-normal text-slate-600"
              />
            </label>

            {error && (
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p>{error}</p>
              </div>
            )}

            {!fundingId && (
              <p className="text-sm text-slate-600">
                Choose Checkout on a pledged item in{" "}
                <Link href="/dashboard/funding" className="font-semibold text-[#C43643] underline">
                  funding history
                </Link>.
              </p>
            )}

            <button
              type="submit"
              disabled={!fundingId || loading}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E54855] px-4 font-bold text-white transition hover:bg-[#C43643] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {loading ? "Opening Stripe Checkout..." : "Continue to Stripe Checkout"}
            </button>
          </form>
        </section>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
