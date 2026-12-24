"use client";

import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useRouter } from "next/navigation";
import { AnimateOnScroll } from "@/components/ui/animate-on-scroll";
import { SectionTitle } from "@/components/ui/section-title";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface DeleteRequestModalProps {
  requestId: string;
  initialStatus: string;
  onDeleteConfirmed: () => void;
}

export function DeleteRequestModal({
  requestId,
  initialStatus,
  onDeleteConfirmed,
}: DeleteRequestModalProps) {
  const { isAuthenticated, user, role } = useAuth();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteConfirmed = async () => {
    setIsDeleting(true);
    setOpen(false);

    try {
      // Delete endpoint not yet implemented in backend
      // The actual API call would be:
      // const res = await fetch(`/api/v1/donation-requests/${requestId}`, {
      //   method: "DELETE",
      //   credentials: "include",
      // });
      //
      // if (!res.ok) {
      //   const errData = await res.json();
      //   throw new Error(errData.message || "Failed to delete request");
      // }

      // Since the delete endpoint is not implemented, we'll call the callback
      // to notify the parent component
      onDeleteConfirmed();
    } catch (err: any) {
      console.error("Delete error:", err);
      setOpen(true);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className="py-8 bg-white/90 backdrop-blur-md">
      <AnimateOnScroll>
        <SectionTitle title="Delete Donation Request" description="Remove a donation request" />
      </AnimateOnScroll>

      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px:8">
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-6 sm:p:8">
          <div className="mb-6">
            <p className="text-sm text-slate-500">Request ID: <span className="text-crimson-600 font-medium">{requestId}</span></p>
            <p className="text-sm text-slate-500">Status: {initialStatus}</p>
          </div>

          <div>
            <Button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full py-2 px-4 bg-white text-slate-600 hover:bg-crimson-50 hover:text-crimson-600 transition-colors rounded-md mb-2"
              aria-label="Close"
            >
              Cancel
            </Button>
            <Button
              onClick={() => handleDeleteConfirmed()}
              disabled={isDeleting}
              className="w-full py-2 px-4 bg-crimson-600 text-white font-medium rounded-md hover:bg-crimson-500 transition-colors"
              aria-label="Delete"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </div>

          <div className="mt-4 p-3 bg-crimson-50 rounded border border-border/50 text-crimson-600 text-sm">
            <p className="mb-0">
              <strong>Note:</strong> The delete endpoint is not yet implemented in the backend.
              The callback will be triggered once the backend endpoint is available.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}