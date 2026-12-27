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
import { DonationRequestFormFields } from "./donation-request-form-fields";
import {
  getRequestFields,
  type DonationRequest,
  type DonationRequestFields,
  type DonationStatus,
  formatDonationStatus,
} from "./donation-request-types";

function StatusBadge({ status }: { status: DonationStatus }) {
  const classes: Record<DonationStatus, string> = {
    pending: "bg-amber-50 text-amber-800 ring-amber-200",
    inprogress: "bg-sky-50 text-sky-800 ring-sky-200",
    done: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    canceled: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${classes[status]}`}>
      {formatDonationStatus(status)}
    </span>
  );
}

function displayDate(value?: string) {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

export function DonationRequestsTable({
  requests,
  onRequestsChange,
}: {
  requests: DonationRequest[];
  onRequestsChange: (requests: DonationRequest[]) => void;
}) {
  const [editingRequest, setEditingRequest] = useState<DonationRequest | null>(null);
  const [deletingRequest, setDeletingRequest] = useState<DonationRequest | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<DonationRequestFields | null>(null);

  const replaceRequest = (updated: DonationRequest) => {
    onRequestsChange(requests.map((request) => request.id === updated.id ? updated : request));
  };

  const updateStatus = async (request: DonationRequest, status: DonationStatus) => {
    setActionError(null);
    setSaving(true);
    try {
      const response = await api.patch<{ id: string; status: DonationStatus }>(
        `/donation-requests/${request.id}/status`,
        { status },
      );
      if (!response.data) throw new Error("The updated request was not returned.");
      replaceRequest({ ...request, status: response.data.status });
      toast.success("Donation request canceled.");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to update this request.");
    } finally {
      setSaving(false);
    }
  };

  const saveEdit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingRequest || !editValues) return;
    setActionError(null);
    setSaving(true);
    try {
      const response = await api.patch<DonationRequest>(
        `/donation-requests/${editingRequest.id}`,
        editValues,
      );
      if (!response.data) throw new Error("The updated request was not returned.");
      replaceRequest(response.data);
      setEditingRequest(null);
      setEditValues(null);
      toast.success("Donation request updated.");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to update this request.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deletingRequest) return;
    setActionError(null);
    setSaving(true);
    try {
      await api.delete<void>(`/donation-requests/${deletingRequest.id}`);
      onRequestsChange(requests.filter((request) => request.id !== deletingRequest.id));
      setDeletingRequest(null);
      toast.success("Donation request deleted.");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to delete this request.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {actionError && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {actionError}
        </p>
      )}
      <div className="-mx-5 overflow-x-auto sm:mx-0">
        <table className="min-w-[1050px] w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-y border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
              <th className="px-5 py-3.5 font-semibold">Recipient</th>
              <th className="px-5 py-3.5 font-semibold">Location</th>
              <th className="px-5 py-3.5 font-semibold">Donation date</th>
              <th className="px-5 py-3.5 font-semibold">Time</th>
              <th className="px-5 py-3.5 font-semibold">Blood group</th>
              <th className="px-5 py-3.5 font-semibold">Status</th>
              <th className="px-5 py-3.5 font-semibold">Donor information</th>
              <th className="px-5 py-3.5 font-semibold">Actions</th>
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
                  <span className="inline-flex rounded-lg bg-[#E54855]/8 px-2.5 py-1.5 font-bold text-[#C43643]">
                    {request.bloodGroup}
                  </span>
                </td>
                <td className="px-5 py-4"><StatusBadge status={request.status} /></td>
                <td className="px-5 py-4">
                  {request.donorSnapshot?.name ? (
                    <div className="flex items-start gap-2">
                      <UserRound className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
                      <div>
                        <p className="font-medium text-[#172B43]">{request.donorSnapshot.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{request.donorSnapshot.email || "Email unavailable"}</p>
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">Awaiting donor confirmation</span>
                  )}
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/donation-requests/${request.id}`}
                      className="inline-flex size-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#172B43]"
                      aria-label={`View request for ${request.recipientName || "recipient"}`}
                      title="View"
                    >
                      <Eye className="size-4" aria-hidden="true" />
                    </Link>
                    {request.status === "pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setActionError(null);
                            setEditingRequest(request);
                            setEditValues(getRequestFields(request));
                          }}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#172B43]"
                          aria-label={`Edit request for ${request.recipientName || "recipient"}`}
                          title="Edit"
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActionError(null);
                            setDeletingRequest(request);
                          }}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700"
                          aria-label={`Delete request for ${request.recipientName || "recipient"}`}
                          title="Delete"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </>
                    )}
                    {request.status === "inprogress" && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled
                          title="Donation completion is confirmed by the hospital"
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-50 px-2 text-xs font-semibold text-emerald-700 opacity-60"
                        >
                          <Check className="size-3.5" aria-hidden="true" />
                          Done
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void updateStatus(request, "canceled")}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-red-50 px-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          {saving ? <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" /> : <X className="size-3.5" aria-hidden="true" />}
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingRequest && editValues && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#172B43]/45 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setEditingRequest(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-request-heading"
            className="my-auto w-full max-w-3xl rounded-2xl bg-white p-5 shadow-xl sm:p-7"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="edit-request-heading" className="text-xl font-bold text-[#172B43]">Edit donation request</h2>
                <p className="mt-1 text-sm text-slate-500">Pending requests can be updated before a donor is assigned.</p>
              </div>
              <button type="button" onClick={() => setEditingRequest(null)} disabled={saving} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close edit dialog">
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={saveEdit} className="space-y-5">
              <DonationRequestFormFields
                values={editValues}
                onChange={(field, value) => setEditValues({ ...editValues, [field]: value })}
              />
              <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-4 sm:flex-row">
                <button type="button" disabled={saving} onClick={() => setEditingRequest(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E54855] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ce3947] disabled:opacity-60">
                  {saving && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                  Save changes
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deletingRequest && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#172B43]/45 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setDeletingRequest(null);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-request-heading"
            aria-describedby="delete-request-description"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div className="flex size-11 items-center justify-center rounded-xl bg-red-50 text-red-700">
                <Trash2 className="size-5" aria-hidden="true" />
              </div>
              <button type="button" onClick={() => setDeletingRequest(null)} disabled={saving} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close delete confirmation">
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <h2 id="delete-request-heading" className="text-lg font-bold text-[#172B43]">Delete this request?</h2>
            <p id="delete-request-description" className="mt-2 text-sm leading-6 text-slate-600">
              This will permanently remove the pending request for {deletingRequest.recipientName || "this recipient"}. This action cannot be undone.
            </p>
            {actionError && <p className="mt-3 text-sm text-red-700" role="alert">{actionError}</p>}
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" disabled={saving} onClick={() => setDeletingRequest(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Keep request</button>
              <button type="button" disabled={saving} onClick={() => void confirmDelete()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                {saving && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                Delete request
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
