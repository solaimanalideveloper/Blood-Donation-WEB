"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CalendarDays,
  Check,
  Clock3,
  Eye,
  LoaderCircle,
  MapPin,
  Pencil,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/lib/api";
import type { DonationRequest, DonationStatus } from "./donation-request-types";
import { formatDonationStatus } from "./donation-request-types";

function RequestStatusBadge({ status }: { status: DonationStatus }) {
  const classes: Record<DonationStatus, string> = {
    pending: "bg-amber-50 text-amber-800 ring-amber-200",
    inprogress: "bg-sky-50 text-sky-800 ring-sky-200",
    done: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    canceled: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${classes[status]}`}
    >
      {formatDonationStatus(status)}
    </span>
  );
}

function displayDate(value?: string) {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date);
}

function RequestActionMenu({
  request,
  saving,
  onCancel,
  onDelete,
}: {
  request: DonationRequest;
  saving: boolean;
  onCancel: (request: DonationRequest) => void;
  onDelete: (request: DonationRequest) => void;
}) {
  const requestLabel = request.recipientName || "recipient";
  const iconButton =
    "inline-flex size-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#172B43] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E54855]";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Link
        href={`/donation-requests/${request.id}`}
        className={iconButton}
        aria-label={`View request for ${requestLabel}`}
        title="View request"
      >
        <Eye className="size-4" aria-hidden="true" />
      </Link>
      {request.status === "pending" && (
        <>
          <Link
            href={`/dashboard/my-donation-requests/${request.id}/edit`}
            className={iconButton}
            aria-label={`Edit request for ${requestLabel}`}
            title="Edit request"
          >
            <Pencil className="size-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => onDelete(request)}
            className={`${iconButton} hover:bg-red-50 hover:text-red-700`}
            aria-label={`Delete request for ${requestLabel}`}
            title="Delete request"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </>
      )}
      {request.status === "inprogress" && (
        <>
          <button
            type="button"
            disabled
            title="Only the assigned hospital can confirm donation completion."
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 opacity-60"
          >
            <Check className="size-3.5" aria-hidden="true" />
            Mark as done
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => onCancel(request)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-50 px-2.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-wait disabled:opacity-50"
          >
            {saving ? (
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <X className="size-3.5" aria-hidden="true" />
            )}
            Cancel request
          </button>
        </>
      )}
    </div>
  );
}

function DonorInformation({
  request,
  currentDonor,
}: {
  request: DonationRequest;
  currentDonor?: { name?: string | null; email?: string };
}) {
  if (request.status !== "inprogress") {
    return <span className="text-sm text-slate-400">—</span>;
  }
  const name = request.donorSnapshot?.name || currentDonor?.name;
  const email = request.donorSnapshot?.email || currentDonor?.email;
  if (!name) return <span className="text-sm text-slate-400">—</span>;

  return (
    <div className="flex items-start gap-2">
      <UserRound className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-medium text-[#172B43]">{name}</p>
        <p className="mt-0.5 break-all text-xs text-slate-500">
          {email || "Email unavailable"}
        </p>
      </div>
    </div>
  );
}

export function DonationRequestsTable({
  requests,
  onRequestsChange,
  currentDonor,
}: {
  requests: DonationRequest[];
  onRequestsChange: (requests: DonationRequest[]) => void;
  currentDonor?: { name?: string | null; email?: string };
}) {
  const [deletingRequest, setDeletingRequest] = useState<DonationRequest | null>(null);
  const [savingRequestId, setSavingRequestId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const updateStatus = async (request: DonationRequest) => {
    setActionError(null);
    setSavingRequestId(request.id);
    try {
      const response = await api.patchProtected<{ id: string; status: DonationStatus }>(
        `/donation-requests/${request.id}/status`,
        { status: "canceled" },
      );
      if (!response.data) throw new Error("The updated request was not returned.");
      const updatedStatus = response.data.status;
      onRequestsChange(
        requests.map((current) =>
          current.id === request.id
            ? { ...current, status: updatedStatus }
            : current,
        ),
      );
      toast.success("Donation request canceled.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to update this request.";
      setActionError(message);
      toast.error(message);
    } finally {
      setSavingRequestId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deletingRequest) return;
    setActionError(null);
    setSavingRequestId(deletingRequest.id);
    try {
      await api.deleteProtected<void>(`/donation-requests/${deletingRequest.id}`);
      onRequestsChange(requests.filter((request) => request.id !== deletingRequest.id));
      setDeletingRequest(null);
      toast.success("Donation request deleted.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to delete this request.";
      setActionError(message);
      toast.error(message);
    } finally {
      setSavingRequestId(null);
    }
  };

  const openDelete = (request: DonationRequest) => {
    setActionError(null);
    setDeletingRequest(request);
  };

  return (
    <>
      {actionError && !deletingRequest && (
        <p
          className="mx-5 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-6"
          role="alert"
        >
          {actionError}
        </p>
      )}

      <div className="space-y-3 p-4 sm:p-5 lg:hidden">
        {requests.map((request) => (
          <article
            key={request.id}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(23,43,67,0.04)]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h4 className="truncate font-semibold text-[#172B43]">
                  {request.recipientName || "Recipient"}
                </h4>
                <p className="mt-1 text-xs text-slate-500">Request #{request.id.slice(-7)}</p>
              </div>
              <RequestStatusBadge status={request.status} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-400">Location</p>
                <p className="mt-1 flex items-start gap-1.5 text-slate-600">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="break-words">{request.district}, {request.upazila}</span>
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Blood group</p>
                <p className="mt-1 font-bold text-[#C43643]">{request.bloodGroup}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Donation date</p>
                <p className="mt-1 flex items-center gap-1.5 text-slate-600">
                  <CalendarDays className="size-3.5 text-slate-400" aria-hidden="true" />
                  {displayDate(request.donationDate || request.createdAt)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Donation time</p>
                <p className="mt-1 flex items-center gap-1.5 text-slate-600">
                  <Clock3 className="size-3.5 text-slate-400" aria-hidden="true" />
                  {request.donationTime || "—"}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-xs font-medium text-slate-400">Donor information</p>
                <div className="mt-1">
                  <DonorInformation request={request} currentDonor={currentDonor} />
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-medium text-slate-400">Actions</p>
              <RequestActionMenu
                request={request}
                saving={savingRequestId === request.id}
                onCancel={(item) => void updateStatus(item)}
                onDelete={openDelete}
              />
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-y border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
              <th scope="col" className="px-5 py-3.5 font-semibold">Recipient name</th>
              <th scope="col" className="px-5 py-3.5 font-semibold">Recipient location</th>
              <th scope="col" className="px-5 py-3.5 font-semibold">Donation date</th>
              <th scope="col" className="px-5 py-3.5 font-semibold">Donation time</th>
              <th scope="col" className="px-5 py-3.5 font-semibold">Blood group</th>
              <th scope="col" className="px-5 py-3.5 font-semibold">Status</th>
              <th scope="col" className="px-5 py-3.5 font-semibold">Donor information</th>
              <th scope="col" className="px-5 py-3.5 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {requests.map((request) => (
              <tr key={request.id} className="transition-colors hover:bg-slate-50/70">
                <td className="px-5 py-4">
                  <p className="font-semibold text-[#172B43]">{request.recipientName || "Recipient"}</p>
                  <p className="mt-1 text-xs text-slate-500">#{request.id.slice(-7)}</p>
                </td>
                <td className="px-5 py-4">
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <MapPin className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    {request.district}, {request.upazila}
                  </span>
                </td>
                <td className="px-5 py-4 text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 text-slate-400" aria-hidden="true" />
                    {displayDate(request.donationDate || request.createdAt)}
                  </span>
                </td>
                <td className="px-5 py-4 text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 className="size-3.5 text-slate-400" aria-hidden="true" />
                    {request.donationTime || "—"}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <span className="inline-flex rounded-lg bg-[#E54855]/[0.08] px-2.5 py-1.5 font-bold text-[#C43643]">
                    {request.bloodGroup}
                  </span>
                </td>
                <td className="px-5 py-4"><RequestStatusBadge status={request.status} /></td>
                <td className="px-5 py-4">
                  <DonorInformation request={request} currentDonor={currentDonor} />
                </td>
                <td className="px-5 py-4">
                  <RequestActionMenu
                    request={request}
                    saving={savingRequestId === request.id}
                    onCancel={(item) => void updateStatus(item)}
                    onDelete={openDelete}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {deletingRequest && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#172B43]/45 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !savingRequestId) {
              setDeletingRequest(null);
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-request-heading"
            aria-describedby="delete-request-description"
            className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex size-11 items-center justify-center rounded-xl bg-red-50 text-red-700">
              <Trash2 className="size-5" aria-hidden="true" />
            </div>
            <h2 id="delete-request-heading" className="text-lg font-bold text-[#172B43]">
              Delete Donation Request?
            </h2>
            <p id="delete-request-description" className="mt-2 text-sm leading-6 text-slate-600">
              Are you sure you want to delete this donation request? This action cannot be undone.
            </p>
            {actionError && (
              <p className="mt-3 text-sm text-red-700" role="alert">{actionError}</p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={Boolean(savingRequestId)}
                onClick={() => setDeletingRequest(null)}
                className="min-h-10 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(savingRequestId)}
                onClick={() => void confirmDelete()}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-wait disabled:opacity-60"
              >
                {savingRequestId && (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                )}
                Delete Request
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
