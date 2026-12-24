"use client";

import { useState, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../hooks/useAuth";
import { AnimateOnScroll } from "@/components/ui/animate-on-scroll";
import { SectionTitle } from "@/components/ui/section-title";

const MOCK_REQUESTS = [
  {
    id: "1",
    bloodGroup: "O+" as const,
    district: "Dhaka",
    upazila: "Savar",
    units: 3,
    status: "pending" as const,
    createdAt: new Date("2024-01-15"),
  },
  {
    id: "2",
    bloodGroup: "A+" as const,
    district: "Chittagong",
    upazila: "Cox's Bazar",
    units: 2,
    status: "inprogress" as const,
    createdAt: new Date("2024-01-10"),
  },
  {
    id: "3",
    bloodGroup: "B+" as const,
    district: "Dhaka",
    upazila: "Gazipur",
    units: 1,
    status: "done" as const,
    createdAt: new Date("2023-12-20"),
  },
];

export function DonationRequestsPage() {
  const { isAuthenticated, user } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [requests, setRequests] = useState<any[]>([]);
  const [filters, setFilters] = useState<{
    status?: "pending" | "inprogress" | "done" | "canceled";
    bloodGroup?: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
    district?: string;
    upazila?: string;
  }>({});

  useEffect(() => {
    if (isAuthenticated && user) {
      let filtered = MOCK_REQUESTS.filter((r) => {
        if (user.role === "admin") return true;
        if (user.role === "donor") return true;
        if (user.role === "recipient") return true;
        return false;
      });
      if (filters.status) {
        filtered = filtered.filter((r) => r.status === filters.status);
      }
      if (filters.bloodGroup) {
        filtered = filtered.filter((r) => r.bloodGroup === filters.bloodGroup);
      }
      if (filters.district) {
        filtered = filtered.filter((r) => r.district === filters.district);
      }
      if (filters.upazila) {
        filtered = filtered.filter((r) => r.upazila === filters.upazila);
      }
      setRequests(filtered);
    }
  }, [isAuthenticated, user, filters]);

  return (
    <div className="flex flex-col min-h-screen">
      <AnimateOnScroll>
        <SectionTitle title="Donation Requests" description="Manage and track donation requests" />
      </AnimateOnScroll>

      <section className="py-8 bg-white/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <select
              onChange={(e: any) => setFilters({ ...filters, status: e.target.value as any })} 
              className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
              disabled={!isAuthenticated}
              value={filters.status || ""}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="inprogress">In Progress</option>
              <option value="done">Done</option>
              <option value="canceled">Canceled</option>
            </select>
            <select
              onChange={(e: any) => setFilters({ ...filters, bloodGroup: e.target.value as any })} 
              className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
              disabled={!isAuthenticated}
              value={filters.bloodGroup || ""}
            >
              <option value="">All Blood Groups</option>
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
              <option value="O+">O+</option>
              <option value="O-">O-</option>
            </select>
            <input
              type="text"
              placeholder="District"
              value={filters.district || ""}
              onChange={(e: any) => setFilters({ ...filters, district: e.target.value })} 
              className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
              disabled={!isAuthenticated}
            />
            <input
              type="text"
              placeholder="Upazila"
              value={filters.upazila || ""}
              onChange={(e: any) => setFilters({ ...filters, upazila: e.target.value })} 
              className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
              disabled={!isAuthenticated}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 my-8">
            {requests.length === 0 && (
              <div className="col-span-full text-center py-12">
                <p className="text-slate-500 text-lg">
                  No requests found.{" "}
                  <Link href="/donation-requests/create" className="text-crimson-600 hover:text-crimson-500 transition-colors">
                    Create your first request
                  </Link>
                </p>
              </div>
            )}
            {requests.map((req) => (
              <div key={req.id} className="bg-white rounded-xl border border-border/50 p-5 hover:border-crimson-200 transition-colors">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-crimson-100 flex items-center justify-center shrink-0">
                    <span className="text-xl font-bold text-crimson-600">{req.bloodGroup}</span>
                  </div>
                  <div>
                    <h3 className="font-medium text-slate-700">{req.bloodGroup} Request</h3>
                    <p className="text-xs text-slate-500">{req.district}, {req.upazila}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold crimson-600">{req.units} units</p>
                    <p className="text-xs text-slate-500">units</p>
                  </div>
                  <span className="text-sm font-medium">
                    {req.status === "pending"
                      ? "text-crimson-600"
                      : req.status === "inprogress"
                        ? "text-crimson-500"
                        : req.status === "done"
                          ? "text-success-600"
                          : "text-slate-500"
                    }{req.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}