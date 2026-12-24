"use client";

import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useRouter } from "next/navigation";
import { AnimateOnScroll } from "@/components/ui/animate-on-scroll";
import { SectionTitle } from "@/components/ui/section-title";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "react-toastify";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export function DonationRequestCreateForm() {
  const { isAuthenticated, user, role } = useAuth();
  const router = useRouter();

  if (!isAuthenticated || !(role === "donor" || role === "recipient")) {
    router.replace("/login");
    return null;
  }

  const [bloodGroup, setBloodGroup] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [units, setUnits] = useState("");
  const [hospitalId, setHospitalId] = useState<string | null>(null);
  const [appointmentId, setAppointmentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/v1/donation-requests", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bloodGroup,
          district,
          upazila,
          units: Number(units),
          hospitalId: hospitalId || null,
          appointmentId: appointmentId || null,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || "Failed to create request");
      }

      const result = await res.json();
      setSuccess(true);
      toast.success("Donation request created.");
      setTimeout(() => {
        setSuccess(false);
        router.replace("/donation-requests");
      }, 2000);
    } catch (err: any) {
      const message = err.message || "Failed to create request. Please try again.";
      setError(message);
      toast.error(message);
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen p-8">Creating donation request...</div>;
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
        <a href="/donation-requests" className="text-crimson-600 hover:text-crimson-500 transition-colors">
          Back to requests
        </a>
      </div>
    );
  }

  return (
    <section className="py-8 bg-white/90 backdrop-blur-md">
      <AnimateOnScroll>
        <SectionTitle title="Create Donation Request" description="Request blood donation" />
      </AnimateOnScroll>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px:8">
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-6 sm:p:8">
          <h2 className="text-2xl font-bold crimson-600 mb-6">New Donation Request</h2>

          {success && (
            <div className="bg-crimson-100 rounded-xl p-4 mb-6 border border-crimson-200">
              <p className="text-crimson-600">
                <svg className="w-5 h-5 mr-2 inline-block align-middle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="18" y1="6" x2="6" y2="6"></line>
                  <line x1="18" y1="18" x2="6" y2="18"></line>
                </svg>
                Request created successfully!
              </p>
            </div>
          )}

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
              <label className="block text-sm font-medium text-slate-700 mb-1">Blood Group</label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value as string)}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
              >
                <option value="">Select blood group</option>
                {bloodGroups.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">District</label>
              <Input
                value={district}
                onChange={(e) => setDistrict(e.target.value as string)}
                className="block w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                placeholder="District"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Upazila</label>
              <Input
                value={upazila}
                onChange={(e) => setUpazila(e.target.value as string)}
                className="block w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                placeholder="Upazila"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Units</label>
              <Input
                type="number"
                value={units}
                onChange={(e) => setUnits(e.target.value as string)}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                min="1"
                placeholder="Number of units"
              />
            </div>

            {role !== "donor" && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Hospital</label>
                <select
                  value={hospitalId || ""}
                  onChange={(e) => setHospitalId(e.target.value as string || null)}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                >
                  <option value="">Select hospital (optional)</option>
                </select>
              </div>
            )}

            <div>
              <Button
                type="submit"
                className="w-full py-3 px-4 bg-crimson-600 text-white font-medium rounded-md hover:bg-crimson-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500 focus-visible:ring-offset-2"
                disabled={!(bloodGroup && district && upazila && units)}
              >
                {success ? "Created" : "Create Request"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}