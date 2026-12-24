"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { useRouter } from "next/navigation";
import { AnimateOnScroll } from "@/components/ui/animate-on-scroll";
import { SectionTitle } from "@/components/ui/section-title";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const fundingStatuses = ["pledged", "paid", "refunded", "failed"];

interface FundingRecord {
  _id: string;
  payerName: string;
  payerEmail: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: Date;
}

export function FundingHistory() {
  const { isAuthenticated, user, role } = useAuth();
  const router = useRouter();

  const [fundings, setFundings] = useState<FundingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [amountFilter, setAmountFilter] = useState("");

  useEffect(() => {
    async function fetchFundings() {
      setLoading(true);
      setError(null);

      try {
        const url = new URL("/api/v1/funding", window.location.origin);
        if (statusFilter) url.searchParams.append("status", statusFilter);
        if (amountFilter) url.searchParams.append("amount", amountFilter);
        url.searchParams.append("page", page.toString());
        url.searchParams.append("limit", "10");

        const res = await fetch(url.toString(), {
          credentials: "include",
          headers: { "Accept": "application/json" },
        });

        if (!res.ok) {
          const errTxt = await res.text();
          throw new Error(errTxt || "Failed to load fundings");
        }

        const result = await res.json();
        // Type the data explicitly
        const data: { data: FundingRecord[]; meta?: { page: number; limit: number } } = result;
        setFundings(data.data || []);
        setPage(data.meta?.page || 1);
        setLoading(false);
      } catch (err: any) {
        setError(err.message || "An unexpected error occurred");
        setLoading(false);
      }
    }

    fetchFundings();
  }, [page, statusFilter, amountFilter]);

  if (loading) {
    return <div className="min-h-screen p-8">Loading funding history...</div>;
  }

  if (error && !fundings.length) {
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
        <a href="/dashboard" className="text-crimson-600 hover:text-crimson-500 transition-colors">
          Back to Dashboard
        </a>
      </div>
    );
  }

  return (
    <section className="py-8 bg-white/90 backdrop-blur-md">
      <AnimateOnScroll>
        <SectionTitle title="Funding History" description="View funding contributions" />
      </AnimateOnScroll>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Filters */}
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-6 mb-6">
          <h3 className="text-font-bold crimson-600 mb-4">Filters</h3>
          <form className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
              >
                <option value="">All statuses</option>
                {fundingStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Min Amount</label>
              <Input
                type="number"
                value={amountFilter}
                onChange={(e) => setAmountFilter(e.target.value as string)}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                placeholder="Minimum amount"
              />
            </div>
            <div>
              <Button type="submit" className="hidden">
                Apply Filters
              </Button>
            </div>
          </form>
        </div>

        {/* Funding History Table */}
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-6 sm:p-8">
          {fundings.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <p>No funding records found</p>
              {statusFilter || amountFilter && (
                <p className="mt-2 text-sm">Try adjusting your filters</p>
              )}
            </div>
          ) : (
            <table className="min-w-full divide divide-border/50">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="p-3 text-left text-font-medium text-slate-700">Contributor</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Amount</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Currency</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Date</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Funding Status</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {fundings.map((funding) => (
                  <tr key={funding._id} className="border-b border-border/50 hover:bg-crimson-50 transition-colors">
                    <td className="p-3 font-medium text-slate-700">
                      {funding.payerName || funding.payerEmail || "Unknown"}
                    </td>
                    <td className="p-3">
                      <span className="text-crimson-600 font-medium">
                        {funding.amount} {funding.currency}
                      </span>
                    </td>
                    <td className="p-3">{funding.currency}</td>
                    <td className="p-3">
                      <span className="text-slate-500 text-sm">
                        {funding.createdAt?.toLocaleDateString() || "N/A"}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className={
                        funding.status === "paid"
                          ? "text-success-600 font-medium"
                          : funding.status === "refunded"
                            ? "text-crimson-400 font-medium"
                            : funding.status === "failed"
                              ? "text-crimson-500 font-medium"
                              : "text-crimson-600 font-medium"
                      }>
                        {funding.status}
                      </span>
                    </td>
                    <td className="p-3">
                      {funding.status === "pledged" && (
                        <Button
                          size="icon"
                          className="p-1 rounded-md hover:bg-crimson-50 transition-colors text-crimson-600"
                          aria-label="Pay funding"
                        >
                          <svg className="w-4 h-4 text-crimson-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="18" y1="6" x2="6" y2="6"></line>
                            <line x1="18" y1="18" x2="6" y2="18"></line>
                          </svg>
                        </Button>
                      )}
                      {funding.status === "paid" && (
                        <svg className="w-5 h-5 text-success-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10"></circle>
                          <line x1="15" y1="9" x2="9" y2="15"></line>
                          <line x1="9" y1="9" x2="15" y2="15"></line>
                        </svg>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {!fundings.length && (
            <p className="text-center text-slate-500 mt-4">
              No funding records found. Create a new funding pledge to get started.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}