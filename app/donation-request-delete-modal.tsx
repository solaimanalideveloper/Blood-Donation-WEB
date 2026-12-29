"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimateOnScroll } from "@/components/ui/animate-on-scroll";
import { SectionTitle } from "@/components/ui/section-title";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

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
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleDeleteConfirmed = async () => {
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await api.deleteProtected<void>(`/donation-requests/${requestId}`);
      onDeleteConfirmed();
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "Unable to delete this donation request.",
      );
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

          {deleteError && (
            <p className="mb-4 text-sm text-red-700" role="alert">{deleteError}</p>
          )}

          <div>
            <Button
              type="button"
              onClick={() => router.back()}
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
              <strong>Note:</strong> Only pending requests can be deleted.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}