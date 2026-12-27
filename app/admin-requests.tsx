"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Droplet, MapPin, MoreHorizontal, X } from "lucide-react";
import { toast } from "react-toastify";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiError, api } from "@/lib/api";

type RequestStatus = "pending" | "inprogress" | "done" | "canceled";
type RequestAction = "approve" | "done" | "cancel" | "delete";
interface AdminRequest {
  id: string;
  recipientName?: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  units: number;
  status: RequestStatus;
  donationDate?: string;
  donationTime?: string;
  createdAt: string;
  donorName?: string | null;
  donorEmail?: string | null;
  contactNumber?: string;
  address?: string;
  requestMessage?: string;
}

const statuses: Array<"all" | RequestStatus> = ["all", "pending", "inprogress", "done", "canceled"];
const statusLabel: Record<RequestStatus, string> = {
  pending: "Pending",
  inprogress: "In progress",
  done: "Done",
  canceled: "Canceled",
};
const statusTone: Record<RequestStatus, string> = {
  pending: "bg-amber-50 text-amber-800",
  inprogress: "bg-sky-50 text-sky-800",
  done: "bg-emerald-50 text-emerald-800",
  canceled: "bg-slate-100 text-slate-600",
};

function localDate(value?: string) {
  if (!value) return "Not specified";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "Not specified" : new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function displayError(error: unknown) {
  return error instanceof ApiError || error instanceof Error ? error.message : "The request could not be completed.";
}

export function AdminRequestsPage() {
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [status, setStatus] = useState<"all" | RequestStatus>("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<AdminRequest | null>(null);
  const [editing, setEditing] = useState<AdminRequest | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    request: AdminRequest;
    action: RequestAction;
  } | null>(null);
  const [confirming, setConfirming] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<AdminRequest[]>("/donation-requests", {
        page,
        limit: 10,
        ...(status === "all" ? {} : { status }),
      });
      setRequests(response.data ?? []);
      setTotal(response.meta?.total ?? 0);
      setTotalPages(Math.max(1, response.meta?.totalPages ?? 1));
    } catch (loadError) {
      setError(displayError(loadError));
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => { void loadRequests(); }, [loadRequests]);

  const confirmAction = async () => {
    if (!confirmation) return;
    const { request, action } = confirmation;
    setConfirming(true);
    try {
      if (action === "delete") {
        await api.delete(`/donation-requests/${request.id}`);
        toast.success("Donation request deleted.");
        setConfirmation(null);
        if (requests.length === 1 && page > 1) setPage((value) => value - 1);
        else await loadRequests();
      } else {
        const next = action === "approve" ? "inprogress" : action === "done" ? "done" : "canceled";
        await api.patch(`/donation-requests/${request.id}/status`, { status: next });
        toast.success(
          action === "approve"
            ? "Donation request approved."
            : action === "done"
              ? "Donation marked as done."
              : "Donation request canceled.",
        );
        setConfirmation(null);
        await loadRequests();
      }
    } catch (actionError) {
      toast.error(displayError(actionError));
    } finally {
      setConfirming(false);
    }
  };

  const saveRequest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    const form = new FormData(event.currentTarget);
    const updates = Object.fromEntries(
      ["recipientName", "bloodGroup", "district", "upazila", "donationDate", "donationTime", "address", "requestMessage"]
        .map((field) => [field, String(form.get(field) ?? "").trim()])
        .filter(([, value]) => value !== ""),
    );
    setSaving(true);
    try {
      await api.patch(`/donation-requests/${editing.id}`, updates);
      toast.success("Donation request updated.");
      setEditing(null);
      await loadRequests();
    } catch (saveError) {
      toast.error(displayError(saveError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <DashboardLayout title="All Donation Requests">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><p className="text-sm text-slate-500">Review and manage blood requests submitted across LifeDrop.</p><h2 className="mt-1 text-2xl font-bold tracking-tight text-[#172B43]">All donation requests</h2></div>
          <span className="w-fit rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-500 shadow-sm"><strong className="text-[#172B43]">{total.toLocaleString()}</strong> requests</span>
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(23,43,67,0.035)]">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div><h3 className="font-bold text-[#172B43]">Request directory</h3><p className="mt-1 text-xs text-slate-500">Use the action menu to view, edit or manage a request.</p></div>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-500"><span>Status</span><select value={status} onChange={(event) => { setStatus(event.target.value as "all" | RequestStatus); setPage(1); }} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#172B43] outline-none focus:border-[#E54855]">{statuses.map((item) => <option key={item} value={item}>{item === "all" ? "All statuses" : statusLabel[item]}</option>)}</select></label>
          </div>
          {error && <div className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}<button type="button" onClick={() => void loadRequests()} className="ml-3 font-semibold underline">Retry</button></div>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left">
              <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-400"><tr><th className="px-5 py-3.5 font-semibold">Recipient / Location</th><th className="px-4 py-3.5 font-semibold">Blood</th><th className="px-4 py-3.5 font-semibold">Donation schedule</th><th className="px-4 py-3.5 font-semibold">Status / Donor</th><th className="px-5 py-3.5 text-right font-semibold">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? Array.from({ length: 5 }, (_, i) => <tr key={i}><td colSpan={5} className="px-5 py-3"><div className="h-12 animate-pulse rounded-lg bg-slate-50" /></td></tr>) : requests.map((request) => (
                  <tr key={request.id} className="align-top hover:bg-slate-50/50">
                    <td className="px-5 py-4"><p className="text-sm font-semibold text-[#172B43]">{request.recipientName || "Blood recipient"}</p><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin className="size-3.5" />{request.upazila}, {request.district}</p></td>
                    <td className="px-4 py-4"><span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-[#C43643]"><Droplet className="size-3.5" />{request.bloodGroup}</span><p className="mt-1.5 text-xs text-slate-500">{request.units} unit{request.units === 1 ? "" : "s"}</p></td>
                    <td className="px-4 py-4"><p className="text-xs font-medium text-[#172B43]">{localDate(request.donationDate)}</p><p className="mt-1 text-xs text-slate-500">{request.donationTime || "Time not specified"}</p></td>
                    <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusTone[request.status]}`}>{statusLabel[request.status]}</span>{request.status === "inprogress" && <p className="mt-2 max-w-48 truncate text-xs font-medium text-[#172B43]">{request.donorName || "Donor not assigned"}</p>}{request.status === "inprogress" && request.donorEmail && <p className="max-w-48 truncate text-[11px] text-slate-500">{request.donorEmail}</p>}</td>
                    <td className="px-5 py-4 text-right"><details className="relative inline-block text-left"><summary className="flex size-9 cursor-pointer list-none items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#172B43]" aria-label={`Actions for request ${request.id}`}><MoreHorizontal className="size-5" /></summary><div className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                      <button type="button" onClick={() => setViewing(request)} className="w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">View details</button>
                      <button type="button" onClick={() => setEditing(request)} className="w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">Edit request</button>
                      {request.status === "pending" && <><div className="my-1 border-t border-slate-100" /><button type="button" onClick={() => setConfirmation({ request, action: "approve" })} className="w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-emerald-700 hover:bg-emerald-50">Approve request</button></>}
                      {request.status === "inprogress" && <><div className="my-1 border-t border-slate-100" /><button type="button" onClick={() => setConfirmation({ request, action: "done" })} className="w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-emerald-700 hover:bg-emerald-50">Mark done</button><button type="button" onClick={() => setConfirmation({ request, action: "cancel" })} className="w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-amber-800 hover:bg-amber-50">Cancel request</button></>}
                      <div className="my-1 border-t border-slate-100" /><button type="button" onClick={() => setConfirmation({ request, action: "delete" })} className="w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-red-700 hover:bg-red-50">Delete request</button>
                    </div></details></td>
                  </tr>
                ))}
                {!loading && !requests.length && <tr><td colSpan={5} className="px-5 py-16 text-center"><span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400"><Droplet className="size-5" /></span><p className="mt-3 text-sm font-semibold text-[#172B43]">No donation requests found</p><p className="mt-1 text-xs text-slate-500">Try a different status filter.</p></td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-slate-500">Showing {total ? (page - 1) * 10 + 1 : 0}–{Math.min(page * 10, total)} of {total} requests</p><div className="flex items-center gap-2"><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || loading} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronLeft className="size-4" />Previous</button><span className="px-2 text-xs font-medium text-slate-500">Page {page} of {totalPages}</span><button type="button" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={page >= totalPages || loading} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40">Next<ChevronRight className="size-4" /></button></div></div>
        </section>

        <Dialog
          open={Boolean(viewing || editing)}
          onOpenChange={(open) => {
            if (!open) {
              setViewing(null);
              setEditing(null);
            }
          }}
        >
          {(viewing || editing) && <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto p-0">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
              <div>
                <DialogTitle>{editing ? "Edit donation request" : "Request details"}</DialogTitle>
                <DialogDescription className="mt-1 text-xs">Request #{(editing || viewing)?.id}</DialogDescription>
              </div>
              <DialogClose
                render={
                  <button type="button" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close dialog" />
                }
              ><X className="size-4" /></DialogClose>
            </div>
            {editing ? <form onSubmit={saveRequest} key={editing.id} className="space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-semibold text-slate-600">Recipient name<input name="recipientName" maxLength={150} defaultValue={editing.recipientName || ""} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600">Blood group<select name="bloodGroup" defaultValue={editing.bloodGroup} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]">{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((group) => <option key={group}>{group}</option>)}</select></label>
                <label className="text-xs font-semibold text-slate-600">District<input name="district" required maxLength={100} defaultValue={editing.district} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600">Upazila<input name="upazila" required maxLength={100} defaultValue={editing.upazila} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600">Donation date<input name="donationDate" type="date" defaultValue={editing.donationDate?.slice(0, 10)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600">Donation time<input name="donationTime" type="time" defaultValue={editing.donationTime} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Address<input name="address" maxLength={500} defaultValue={editing.address || ""} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Request message<textarea name="requestMessage" maxLength={1000} defaultValue={editing.requestMessage || ""} rows={3} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-[#172B43]" /></label>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600">Cancel</button><button disabled={saving} type="submit" className="rounded-lg bg-[#E54855] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Saving..." : "Save changes"}</button></div>
            </form> : viewing && <div className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2">
              <Detail label="Recipient" value={viewing.recipientName || "Not specified"} /><Detail label="Blood group / units" value={`${viewing.bloodGroup} · ${viewing.units} units`} /><Detail label="Location" value={`${viewing.upazila}, ${viewing.district}`} /><Detail label="Donation schedule" value={`${localDate(viewing.donationDate)} · ${viewing.donationTime || "Time not specified"}`} /><Detail label="Status" value={statusLabel[viewing.status]} /><Detail label="Donor" value={viewing.donorName || "Not assigned"} />{viewing.donorEmail && <Detail label="Donor email" value={viewing.donorEmail} />}{viewing.contactNumber && <Detail label="Contact" value={viewing.contactNumber} />}{viewing.address && <Detail label="Address" value={viewing.address} />}{viewing.requestMessage && <Detail label="Message" value={viewing.requestMessage} />}
            </div>}
          </DialogContent>}
        </Dialog>
        <ConfirmDialog
          open={confirmation !== null}
          onOpenChange={(open) => { if (!open && !confirming) setConfirmation(null); }}
          title={
            confirmation?.action === "delete"
              ? "Delete donation request?"
              : confirmation?.action === "approve"
                ? "Approve donation request?"
                : confirmation?.action === "done"
                  ? "Mark donation as done?"
                  : "Cancel donation request?"
          }
          description={
            confirmation?.action === "delete"
              ? `This will permanently delete the request for ${confirmation.request.recipientName || "this recipient"}.`
              : confirmation?.action === "approve"
                ? `Approve the request for ${confirmation.request.recipientName || "this recipient"} and move it to In Progress?`
                : confirmation?.action === "done"
                  ? "Mark this in-progress request as completed?"
                  : "Cancel this in-progress donation request?"
          }
          confirmLabel={
            confirmation?.action === "delete"
              ? "Delete request"
              : confirmation?.action === "approve"
                ? "Approve request"
                : confirmation?.action === "done"
                  ? "Mark done"
                  : "Cancel request"
          }
          destructive={confirmation?.action === "delete" || confirmation?.action === "cancel"}
          pending={confirming}
          onConfirm={() => void confirmAction()}
        />
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 text-sm font-medium text-[#172B43]">{value}</p></div>;
}
