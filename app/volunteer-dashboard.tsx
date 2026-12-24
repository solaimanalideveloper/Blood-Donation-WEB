"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { useRouter } from "next/navigation";
import { AnimateOnScroll } from "@/components/ui/animate-on-scroll";
import { SectionTitle } from "@/components/ui/section-title";
import { StatsGrid } from "@/components/ui/stats-grid";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const statusOptions = ["pending", "inprogress", "done", "canceled"];

interface DonationRequest {
  id: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  units: number;
  status: string;
  createdAt: Date;
}

export function VolunteerDashboard() {
  const { isAuthenticated, user, role } = useAuth();
  const router = useRouter();

  // Check if user is volunteer
  if (!isAuthenticated || role !== "volunteer") {
    router.replace("/login");
    return null;
  }

  const [statusFilter, setStatusFilter] = useState("");
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchRequests() {
      setLoading(true);
      setError(null);

      try {
        const url = new URL("/api/v1/donation-requests", window.location.origin);
        if (statusFilter) url.searchParams.append("status", statusFilter);

        const res = await fetch(url.toString(), {
          credentials: "include",
          headers: { "Accept": "application/json" },
        });

        if (!res.ok) {
          const errTxt = await res.text();
          throw new Error(errTxt || "Failed to load requests");
        }

        const result = await res.json();
        setRequests(result.data || []);
        setLoading(false);
      } catch (err: any) {
        setError(err.message || "An unexpected error occurred");
        setLoading(false);
      }
    }

    fetchRequests();
  }, [statusFilter]);

  if (loading) {
    return <div className="min-h-screen p-8">Loading volunteer dashboard...</div>;
  }

  if (error && !requests.length) {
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
        <SectionTitle title="Volunteer Dashboard" description="Volunteer management panel" />
      </AnimateOnScroll>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Statistics Cards */}
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-6 sm:p-8 mb-8">
          <h2 className="text-2xl font-bold crimson-600 mb-4">Overview</h2>
          <p className="text-lg text-slate-600">
            Hello! You are logged in as a volunteer.
          </p>
          <p className="text-lg text-slate-600">
            {requests.length} donation request(s) visible in your view.
          </p>
        </div>

        {/* Donation Requests Table */}
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-6 sm:p-8">
          <h3 className="text-font-bold crimson-600 mb-4">Donation Requests</h3>

          {/* Filters */}
          <form className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
              >
                <option value="">All statuses</option>
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </form>

          {/* Requests Table */}
          {requests.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <p>No donation requests found</p>
            </div>
          ) : (
            <table className="min-w-full divide divide-border/50">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="p-3 text-left text-font-medium text-slate-700">Request ID</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Blood Group</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">District</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Upazila</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Units</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Status</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Created</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((req) => (
                  <tr key={req.id} className="border-b border-border/50 hover:bg-crimson-50 transition-colors">
                    <td className="p-3 font-medium text-slate-700">
                      <a
                        href={`/donation-requests/${req.id}`}
                        className="text-crimson-600 hover:text-crimson-500 transition-colors"
                      >
                        {req.id}
                      </a>
                    </td>
                    <td className="p-3">
                      <span className="text-crimson-600 font-medium">{req.bloodGroup}</span>
                    </td>
                    <td className="p-3">{req.district}</td>
                    <td className="p-3">{req.upazila}</td>
                    <td className="p-3">
                      <span className="text-crimson-600">{req.units} units</span>
                    </td>
                    <td className="p-3">
                      <span className={
                        req.status === "pending"
                          ? "text-crimson-600"
                          : req.status === "inprogress"
                            ? "text-crimson-500"
                            : req.status === "done"
                              ? "text-success-600"
                              : "text-crimson-400"
                      }>
                        {req.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className="text-slate-500 text-sm">{req.createdAt.toLocaleDateString()}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}