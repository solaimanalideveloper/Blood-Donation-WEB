"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { useRouter } from "next/navigation";
import { AnimateOnScroll } from "@/components/ui/animate-on-scroll";
import { SectionTitle } from "@/components/ui/section-title";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "react-toastify";

export function PaymentCheckoutPage() {
  const { isAuthenticated, user, role } = useAuth();
  const router = useRouter();

  // Check if user can create checkout (donor, recipient, hospital, admin)
  if (!isAuthenticated || !(role === "donor" || role === "recipient" || role === "hospital" || role === "admin")) {
    router.replace("/login");
    return null;
  }

  const [fundingId, setFundingId] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("BDT");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [sessionId, setSessionId] = useState("");

  useEffect(() => {
    // Parse fundingId from URL if provided
    const urlParams = new URLSearchParams(window.location.search);
    const fundingIdFromUrl = urlParams.get("fundingId");
    if (fundingIdFromUrl) {
      setFundingId(fundingIdFromUrl);
    }
  }, []);

  const onSubmit = async () => {
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/v1/payment/checkout", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fundingId,
          amount: Number(amount),
          currency,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || "Failed to create checkout session");
      }

      const result = await res.json();
      // Type assertion for the result
      const data = result as { data: { sessionId: string } };
      setSessionId(data.data.sessionId);
      setSuccess(true);
      toast.success("Checkout session created. Payment is not yet confirmed.");

      // Navigate to status page
      setTimeout(() => {
        setSuccess(false);
        router.replace(`/payment-status?session_id=${data.data.sessionId}`);
      }, 1000);
    } catch (err: any) {
      const message = err.message || "Failed to create checkout session. Please try again.";
      setError(message);
      toast.error(message);
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen p-8">Creating checkout session...</div>;
  }

  if (error && !success) {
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

  if (success) {
    return (
      <div className="min-h-screen bg-crimson-100 rounded-xl p-8 mb-8">
        <p className="text-crimson-600">
          <svg className="w-5 h-5 mr-2 inline-block align-middle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="18" y1="6" x2="6" y2="6"></line>
            <line x1="18" y1="18" x2="6" y2="18"></line>
          </svg>
          Checkout session created successfully!
        </p>
        <p className="mt-4">
          You are being redirected to the payment gateway...
        </p>
        <p className="mt-4">
          <a href={`/payment-status?session_id=${sessionId}`} className="text-crimson-600 hover:text-crimson-500 transition-colors">
            View Payment Status
          </a>
        </p>
      </div>
    );
  }

  return (
    <section className="py-8 bg-white/90 backdrop-blur-md">
      <AnimateOnScroll>
        <SectionTitle title="Make a Funding Contribution" description="Donate to support blood donation" />
      </AnimateOnScroll>

      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-6 sm:p-8">
          <h2 className="text-2xl font-bold crimson-600 mb-6">Make a Funding Contribution</h2>

          {error && !success && (
            <p className="text-crimson-600 text-sm mb-4">
              <svg className="w-5 h-5 mr-2 inline-block align-middle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="15" y1="9" x2="9" y2="15"></line>
                <line x1="9" y1="9" x2="15" y2="15"></line>
              </svg>
              {error}
            </p>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Funding ID</label>
              <Input
                value={fundingId}
                onChange={(e) => setFundingId(e.target.value)}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                placeholder="Funding ID"
                disabled={true}
              />
              <span className="text-sm text-slate-500">Enter the Funding ID you want to support</span>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Amount</label>
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                min="1"
                placeholder="Contribution amount"
              />
              <span className="text-sm text-slate-500">BDT (Bangladeshi Taka)</span>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
              >
                <option value="BDT">BDT (Bangladeshi Taka)</option>
                <option value="USD">USD (US Dollar)</option>
              </select>
            </div>

            <div>
              <Button
                type="submit"
                disabled={!fundingId || !amount}
                className="w-full py-3 px-4 bg-crimson-600 text-white font-medium rounded-md hover:bg-crimson-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500 focus-visible:ring-offset-2"
              >
                {success ? "Created" : "Create Checkout Session"}
              </Button>
            </div>
          </form>

          {/* Important notice */}
          <div className="mt-6 p-4 bg-crimson-50 rounded border border-border/50 text-crimson-600 text-sm">
            <p className="mb-0">
              <strong>Important:</strong> This creates a Stripe checkout session for verification.
              The payment is not confirmed until the backend webhook event is received.
              Do not consider the payment verified until you see "Payment Confirmed" status.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}