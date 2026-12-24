"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimateOnScroll } from "@/components/ui/animate-on-scroll";
import { SectionTitle } from "@/components/ui/section-title";

import { cn } from "@/lib/utils";

const MOCK_DONATION_REQUESTS = [
  {
    id: "1",
    bloodGroup: "O+",
    district: "Dhaka",
    upazila: "Savar",
    units: 3,
    status: "pending",
    createdAt: new Date("2024-01-15"),
  },
  {
    id: "2",
    bloodGroup: "A+",
    district: "Chittagong",
    upazila: "Cox's Bazar",
    units: 2,
    status: "inprogress",
    createdAt: new Date("2024-01-10"),
  },
  {
    id: "3",
    bloodGroup: "B+",
    district: "Dhaka",
    upazila: "Gazipur",
    units: 1,
    status: "done",
    createdAt: new Date("2023-12-20"),
  },
];

interface DonorDashboardData {
  donationRequests: any[];
  profile: any;
}

export function DonorDashboardOverview() {
  const { isAuthenticated, user, role } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<DonorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || role !== "donor") {
      router.replace("/login");
      return;
    }

    async function fetchData() {
      setLoading(true);
      setError(null);

      try {
        // Fetch personal donation requests
        const reqRes = await fetch("/api/v1/donation-requests", {
          credentials: "include",
          headers: { "Accept": "application/json" },
        });

        if (!reqRes.ok) {
          const errTxt = await reqRes.text();
          throw new Error(errTxt || "Failed to load requests");
        }
        const requests = await reqRes.json();

        // Fetch donor profile
        const profRes = await fetch("/api/v1/user/me", {
          credentials: "include",
          headers: { "Accept": "application/json" },
        });

        if (!profRes.ok) {
          const errTxt = await profRes.text();
          throw new Error(errTxt || "Failed to load profile");
        }
        const profile = await profRes.json();

        setData({
          donationRequests: requests.data?.filter((r: any) => r.donorId === user?.id) || MOCK_DONATION_REQUESTS.slice(0, 3),
          profile: profile.data || {},
        });
        setLoading(false);
      } catch (err: any) {
        setError(err.message || "An unexpected error occurred");
        setLoading(false);
      }
    }

    fetchData();
  }, [isAuthenticated, role, user?.id, router]);

  // Refresh on dashboard reload to prevent redirect
  useEffect(() => {
    if (loading) setLoading(false);
  }, [loading]);

  if (loading) {
    return <div className="min-h-screen p-8">Loading donor dashboard...</div>;
  }

  if (error && !data) {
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
        <a href="/login" className="text-crimson-600 hover:text-crimson-500 transition-colors">
          Sign in again
        </a>
      </div>
    );
  }

  if (!data) {
    return <div className="min-h-screen p-8">No data available</div>;
  }

  // Determine status color class
  const getStatusClass = (status: string) => {
    if (status === "pending") return "text-crimson-600";
    if (status === "inprogress") return "text-crimson-500";
    return "text-success-600";
  };

  return (
    <section className="py-8 bg-white/90 backdrop-blur-md">
      <AnimateOnScroll>
        <SectionTitle title="Welcome" description="Donor Dashboard" />
      </AnimateOnScroll>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Latest Donation Requests */}
        <div className="bg-white rounded-xl border border-border/50 p-6 mb-8">
          <h3 className="text-xl font-bold crimson-600 mb-4">Latest Donation Requests</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.donationRequests.slice(0, 3).map((req) => (
              <div
                key={req.id}
                className="bg-crimson-50 rounded-xl p-4 border border-border/50 hover:border-crimson-200 transition-colors"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-crimson-100 flex items-center justify-center shrink-0">
                    <span className="text-xl font-bold text-crimson-600">{req.bloodGroup}</span>
                  </div>
                  <div>
                    <p className="font-medium text-slate-700">{req.bloodGroup} Request</p>
                    <p className="text-xs text-slate-500">{req.district}, {req.upazila}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-2xl font-bold crimson-600">{req.units} units</p>
                  <span className="text-sm font-medium">{req.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Welcome Message */}
        <div className="mb-8">
          <p className="text-lg text-slate-600">
            Hello, {data.profile.name || "Donor"}! Thank you for your generous contributions. Your blood donations save lives every day.
          </p>
        </div>
      </div>
    </section>
  );
}