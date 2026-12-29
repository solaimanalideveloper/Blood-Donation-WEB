"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ApiError, api } from "@/lib/api";
import { getDonationRequestBackHref } from "@/lib/donation-request-navigation";
import { useAuth } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { toast } from "react-toastify";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { canAcceptDonation } from "@/lib/donation-request-donate";

type RequestStatus = "pending" | "inprogress" | "done" | "canceled";

interface DonationRequest {
  id: string;
  recipientName?: string;
  contactNumber?: string;
  division?: string;
  hospitalName?: string;
  address?: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  units: number;
  status: RequestStatus;
  donationDate?: string;
  donationTime?: string;
  requestMessage?: string;
  createdAt: string;
  donorSnapshot?: {
    name: string;
    bloodGroup: string;
    phone: string | null;
    email: string;
  } | null;
  requesterName?: string | null;
  requesterEmail?: string | null;
  isRequester?: boolean;
}

function DonationRequestDetails({ id }: { id: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const backHref = getDonationRequestBackHref(user?.role);
  const [request, setRequest] = useState<DonationRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDonateOpen, setIsDonateOpen] = useState(false);
  const [isDonating, setIsDonating] = useState(false);

  const loadRequest = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.getProtected<DonationRequest>(`/donation-requests/${id}`);
      if (!response.data) {
        throw new Error("The API returned an incomplete donation request.");
      }
      setRequest(response.data);
    } catch (loadError) {
      if (loadError instanceof ApiError && loadError.status === 401) {
        router.replace(`/login?callbackUrl=${encodeURIComponent(`/donation-requests/${id}`)}`);
        return;
      }
      setError(loadError instanceof Error ? loadError.message : "Unable to load this request.");
      setRequest(null);
    } finally {
      setIsLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    void loadRequest();
  }, [loadRequest]);

  const canDonate = request
    ? canAcceptDonation(request.status, user?.role, user?.status, request.isRequester === true)
    : false;

  const confirmDonation = async () => {
    if (!request || isDonating) return;
    setIsDonating(true);
    try {
      await api.patchProtected(`/donation-requests/${request.id}/status`, { status: "inprogress" });
      setIsDonateOpen(false);
      toast.success("You have accepted this donation request.");
      await loadRequest();
    } catch (donationError) {
      toast.error(
        donationError instanceof Error
          ? donationError.message
          : "Unable to accept this donation request.",
      );
    } finally {
      setIsDonating(false);
    }
  };

  return (
    <DashboardLayout title="Donation Request">
      {isLoading ? (
        <p className="mx-auto max-w-4xl p-8 text-center text-slate-600">Loading request details...</p>
      ) : error ? (
        <section className="mx-auto max-w-4xl rounded-xl border border-red-200 bg-red-50 p-6" role="alert">
          <p className="text-red-800">{error}</p>
          <button onClick={() => void loadRequest()} className="mt-3 font-medium underline">Try again</button>
          <Link href={backHref} className="ml-4 font-medium text-crimson-700 underline">
            Back to requests
          </Link>
        </section>
      ) : request ? (
        <section className="mx-auto max-w-4xl rounded-xl border border-border/70 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-wide text-slate-500">Donation request</p>
              <h2 className="mt-1 text-2xl font-bold text-[#172B43]">{request.recipientName || "Recipient request"}</h2>
              <p className="mt-1 font-semibold text-[#C43643]">{request.bloodGroup} blood · {request.units} {request.units === 1 ? "unit" : "units"}</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${
              request.status === "pending" ? "bg-amber-50 text-amber-800" :
                request.status === "inprogress" ? "bg-sky-50 text-sky-800" :
                  request.status === "done" ? "bg-emerald-50 text-emerald-800" :
                    "bg-slate-100 text-slate-600"
            }`}>
              {request.status === "inprogress" ? "In Progress" : request.status.charAt(0).toUpperCase() + request.status.slice(1)}
            </span>
          </div>
          <dl className="mt-8 grid gap-6 sm:grid-cols-2">
            <div><dt className="text-sm text-slate-500">Requester</dt><dd className="mt-1 font-medium">{request.requesterName || "Not specified"}</dd></div>
            <div><dt className="text-sm text-slate-500">Requester email</dt><dd className="mt-1 font-medium">{request.requesterEmail || "Not specified"}</dd></div>
            <div><dt className="text-sm text-slate-500">Recipient</dt><dd className="mt-1 font-medium">{request.recipientName || "Not specified"}</dd></div>
            {request.contactNumber && <div><dt className="text-sm text-slate-500">Contact number</dt><dd className="mt-1 font-medium"><a href={`tel:${request.contactNumber}`} className="text-crimson-700 underline">{request.contactNumber}</a></dd></div>}
            <div><dt className="text-sm text-slate-500">Recipient location</dt><dd className="mt-1 font-medium">{[request.division, request.district, request.upazila].filter(Boolean).join(", ")}</dd></div>
            <div><dt className="text-sm text-slate-500">Hospital</dt><dd className="mt-1 font-medium">{request.hospitalName || "Not specified"}</dd></div>
            <div><dt className="text-sm text-slate-500">Full address</dt><dd className="mt-1 font-medium">{request.address || "Not specified"}</dd></div>
            <div><dt className="text-sm text-slate-500">Requested donation date</dt><dd className="mt-1 font-medium">{request.donationDate ? new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(`${request.donationDate.slice(0, 10)}T00:00:00`)) : "Not specified"}</dd></div>
            <div><dt className="text-sm text-slate-500">Requested donation time</dt><dd className="mt-1 font-medium">{request.donationTime || "Not specified"}</dd></div>
            <div><dt className="text-sm text-slate-500">Posted</dt><dd className="mt-1 font-medium">{new Date(request.createdAt).toLocaleDateString()}</dd></div>
          </dl>
          <section className="mt-8 border-t border-border pt-6">
            <h3 className="font-semibold text-slate-900">Request message</h3>
            <p className="mt-2 whitespace-pre-wrap text-slate-600">{request.requestMessage || "Not specified"}</p>
          </section>
          {request.donorSnapshot && (
            <section className="mt-8 border-t border-border pt-6">
              <h2 className="font-semibold text-slate-900">Donor details</h2>
              <p className="mt-2 text-slate-700">{request.donorSnapshot.name} · {request.donorSnapshot.bloodGroup}</p>
              {request.donorSnapshot.phone && <p className="mt-1 text-slate-600">{request.donorSnapshot.phone}</p>}
              <p className="mt-1 text-slate-600">{request.donorSnapshot.email}</p>
            </section>
          )}
          {canDonate && (
            <button
              type="button"
              onClick={() => setIsDonateOpen(true)}
              className="mt-8 w-full rounded-lg bg-crimson-600 px-5 py-3 font-semibold text-white transition hover:bg-crimson-700 sm:w-auto"
            >
              Donate
            </button>
          )}
          <Link href={backHref} className="mt-8 inline-block font-medium text-crimson-700 underline">
            Back to requests
          </Link>
          <Dialog open={isDonateOpen} onOpenChange={(open) => {
            if (!isDonating) setIsDonateOpen(open);
          }}>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogTitle>Confirm your donation</DialogTitle>
              <DialogDescription className="mt-1">
                Review the request and confirm that you can donate.
              </DialogDescription>
              <dl className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <div><dt className="text-sm text-slate-500">Donor name</dt><dd className="mt-1 font-medium">{user?.name || "Not specified"}</dd></div>
                <div><dt className="text-sm text-slate-500">Donor email</dt><dd className="mt-1 break-all font-medium">{user?.email}</dd></div>
                <div><dt className="text-sm text-slate-500">Recipient</dt><dd className="mt-1 font-medium">{request.recipientName || "Not specified"}</dd></div>
                <div><dt className="text-sm text-slate-500">Blood group</dt><dd className="mt-1 font-medium">{request.bloodGroup}</dd></div>
                <div><dt className="text-sm text-slate-500">Location</dt><dd className="mt-1 font-medium">{request.district}, {request.upazila}</dd></div>
                <div><dt className="text-sm text-slate-500">Hospital</dt><dd className="mt-1 font-medium">{request.hospitalName || "Not specified"}</dd></div>
                <div><dt className="text-sm text-slate-500">Donation date and time</dt><dd className="mt-1 font-medium">{request.donationDate || "Not specified"} · {request.donationTime || "Not specified"}</dd></div>
              </dl>
              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={isDonating}
                  onClick={() => setIsDonateOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDonating}
                  onClick={() => void confirmDonation()}
                  className="rounded-lg bg-crimson-600 px-4 py-2.5 font-semibold text-white hover:bg-crimson-700 disabled:cursor-wait disabled:opacity-60"
                >
                  {isDonating ? "Submitting..." : "Confirm Donation"}
                </button>
              </div>
            </DialogContent>
          </Dialog>
        </section>
      ) : null}
    </DashboardLayout>
  );
}

export default function DonationRequestDetailRoute() {
  const params = useParams<{ id: string }>();
  return (
    <ProtectedRoute>
      <DonationRequestDetails id={params.id} />
    </ProtectedRoute>
  );
}
