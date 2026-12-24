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

const statusOptions = [
  { value: "pending", label: "Pending" },
  { value: "inprogress", label: "In Progress" },
  { value: "done", label: "Done" },
  { value: "canceled", label: "Canceled" },
];

interface EditRequestStatusProps {
  requestId: string;
  initialStatus?: string;
  onStatusChanged?: (newStatus: string) => void;
}

export function EditRequestStatusModal({
  requestId,
  initialStatus,
  onStatusChanged,
}: EditRequestStatusProps) {
  const { isAuthenticated, user, role } = useAuth();
  const router = useRouter();

  if (!isAuthenticated) {
    router.replace("/login");
    return null;
  }

  const [status, setStatus] = useState(initialStatus || "pending");
  const [open, setOpen] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      const res = await fetch(`/api/v1/donation-requests/${requestId}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || "Failed to update status");
      }

      const result = await res.json();
      setSuccess(true);
      setOpen(false);
      setStatus(result.data.status);
      toast.success("Donation request status updated.");

      if (onStatusChanged) {
        onStatusChanged(result.data.status);
      }

      setTimeout(() => {
        setSuccess(false);
      }, 2000);
    } catch (err: any) {
      const message = err.message || "Failed to update status. Please try again.";
      setError(message);
      toast.error(message);
    }
  };

  return (
    <section className="py-8 bg-white/90 backdrop-blur-md">
      <AnimateOnScroll>
        <SectionTitle title="Edit Request Status" description="Update donation request status" />
      </AnimateOnScroll>

      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px:8">
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-6 sm:p:8">
          <div className="mb-6">
            <p className="text-sm text-slate-500">Request ID: <span className="text-crimson-600 font-medium">{requestId}</span></p>
            {initialStatus && (
              <p className="mt-2">
                Current status: <span className={
                  initialStatus === "pending"
                    ? "text-crimson-600"
                    : initialStatus === "inprogress"
                      ? "text-crimson-500"
                      : initialStatus === "done"
                        ? "text-success-600"
                        : "text-crimson-400"
                }>{initialStatus}</span>
              </p>
            )}
          </div>

          {success ? (
            <div className="bg-crimson-100 rounded-xl p-4 mb-6 border border-crimson-200">
              <p className="text-crimson-600">
                <svg className="w-5 h-5 mr-2 inline-block align-middle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="18" y1="6" x2="6" y2="6"></line>
                  <line x1="18" y1="18" x2="6" y2="18"></line>
                </svg>
                Status updated successfully!
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">New Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as string)}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                >
                  <option value="">Select status</option>
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Button
                  type="submit"
                  className="w-full py-3 px-4 bg-crimson-600 text-white font-medium rounded-md hover:bg-crimson-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500 focus-visible:ring-offset-2"
                  disabled={error ? true : false}
                >
                  {error ? "Error" : "Update Status"}
                </Button>
              </div>

              {error && (
                <p className="mt-2 text-crimson-600 text-sm">
                  <svg className="w-5 h-5 mr-2 inline-block align-middle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="15" y1="9" x2="9" y2="15"></line>
                    <line x1="9" y1="9" x2="15" y2="15"></line>
                  </svg>
                  {error}
                </p>
              )}
            </form>
          )}

          {error && (
            <p className="mt-2 text-crimson-600 text-sm">
              <svg className="w-5 h-5 mr-2 inline-block align-middle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="15" y1="9" x2="9" y2="15"></line>
                <line x1="9" y1="9" x2="15" y2="15"></line>
              </svg>
              {error}
            </p>
          )}

          <div className="mt-4">
            <Button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full py-2 px-4 bg-white text-slate-600 hover:bg-crimson-50 hover:text-crimson-600 transition-colors rounded-md mb-2"
              aria-label="Close"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => setOpen(true)}
              className="w-full py-2 px-4 bg-crimson-600 text-white font-medium rounded-md hover:bg-crimson-500 transition-colors"
              aria-label="Update"
            >
              Update
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}