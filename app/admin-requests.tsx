"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Droplet,
  FileHeart,
  LoaderCircle,
  MapPin,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiError, api } from "@/lib/api";
import { bangladeshDistricts } from "@/lib/bangladesh-location";

type RequestStatus = "pending" | "inprogress" | "done" | "canceled";
type RequestFilters = {
  search: string;
  bloodGroup: string;
  status: string;
  district: string;
  startDate: string;
  endDate: string;
};
type RequestAction = { type: "status"; status: RequestStatus } | { type: "delete" };

interface AdminRequest {
  id: string;
  recipientName?: string | null;
  bloodGroup: string;
  district: string;
  upazila: string;
  division?: string;
  units: number;
  status: RequestStatus;
  donationDate?: string;
  donationTime?: string;
  createdAt: string;
  requesterName?: string | null;
  donorName?: string | null;
  donorEmail?: string | null;
  donorSnapshot?: {
    name?: string;
    email?: string;
    bloodGroup?: string;
    district?: string;
    upazila?: string;
    phone?: string | null;
  } | null;
  hospitalName?: string;
  contactNumber?: string;
  address?: string;
  requestMessage?: string;
}

interface AdminStats {
  totalRequests: number;
  requestsByStatus: Record<RequestStatus, number>;
}

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const districtOptions = [...bangladeshDistricts].sort((a, b) => a.name.localeCompare(b.name));
const statuses: RequestStatus[] = ["pending", "inprogress", "done", "canceled"];
const emptyFilters: RequestFilters = {
  search: "",
  bloodGroup: "",
  status: "",
  district: "",
  startDate: "",
  endDate: "",
};
const statusLabel: Record<RequestStatus, string> = {
  pending: "Pending",
  inprogress: "In Progress",
  done: "Done",
  canceled: "Canceled",
};
const statusTone: Record<RequestStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  inprogress: "bg-blue-100 text-blue-800",
  done: "bg-emerald-100 text-emerald-800",
  canceled: "bg-rose-100 text-rose-800",
};

function formatDate(value?: string) {
  if (!value) return "Not specified";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "Not specified"
    : new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function formatCreatedDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not specified"
    : new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function displayError(error: unknown) {
  return error instanceof ApiError || error instanceof Error
    ? error.message
    : "The request could not be completed.";
}

function StatusBadge({ status }: { status: RequestStatus }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusTone[status]}`}>
      {statusLabel[status]}
    </span>
  );
}

export function AdminRequestsPage() {
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [draftFilters, setDraftFilters] = useState<RequestFilters>(emptyFilters);
  const [filters, setFilters] = useState<RequestFilters>(emptyFilters);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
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
      const response = await api.getProtected<AdminRequest[]>("/donation-requests", {
        page,
        limit: pageSize,
        search: filters.search || undefined,
        bloodGroup: filters.bloodGroup || undefined,
        status: filters.status || undefined,
        district: filters.district || undefined,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
      });
      setRequests(response.data ?? []);
      setTotal(response.meta?.total ?? 0);
      setTotalPages(Math.max(1, response.meta?.totalPages ?? 1));
    } catch (loadError) {
      setError(displayError(loadError));
    } finally {
      setLoading(false);
    }
  }, [filters, page, pageSize]);

  const loadStats = useCallback(async () => {
    setStatsError(null);
    try {
      const response = await api.getProtected<AdminStats>("/dashboard/stats");
      if (!response.data) throw new Error("The dashboard statistics response was empty.");
      setStats(response.data);
    } catch (loadError) {
      setStatsError(displayError(loadError));
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const updateDraft = (key: keyof RequestFilters, value: string) => {
    setDraftFilters((current) => ({ ...current, [key]: value }));
  };

  const searchRequests = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setFilters({ ...draftFilters });
  };

  const resetFilters = () => {
    setDraftFilters(emptyFilters);
    setFilters(emptyFilters);
    setPage(1);
  };

  const confirmAction = async () => {
    if (!confirmation) return;
    const { request, action } = confirmation;
    setConfirming(true);
    try {
      if (action.type === "delete") {
        await api.deleteProtected(`/donation-requests/${request.id}`);
        toast.success("Donation request deleted.");
        setConfirmation(null);
        if (requests.length === 1 && page > 1) setPage((value) => value - 1);
        else await loadRequests();
        await loadStats();
      } else {
        await api.patchProtected(`/donation-requests/${request.id}/status`, { status: action.status });
        toast.success(`Request status changed to ${statusLabel[action.status]}.`);
        setConfirmation(null);
        await loadRequests();
        await loadStats();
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
    const fields = [
      "recipientName",
      "bloodGroup",
      "division",
      "district",
      "upazila",
      "hospitalName",
      "donationDate",
      "donationTime",
      "contactNumber",
      "address",
      "requestMessage",
    ];
    const updates: Record<string, string | number> = Object.fromEntries(
      fields
        .map((field) => [field, String(form.get(field) ?? "").trim()])
        .filter(([, value]) => value !== ""),
    );
    updates.units = Number(form.get("units"));
    setSaving(true);
    try {
      await api.patchProtected(`/donation-requests/${editing.id}`, updates);
      toast.success("Donation request updated.");
      setEditing(null);
      await loadRequests();
    } catch (saveError) {
      toast.error(displayError(saveError));
    } finally {
      setSaving(false);
    }
  };

  const count = (status: RequestStatus) => stats?.requestsByStatus[status] ?? 0;
  const confirmationStatus = confirmation?.action.type === "status"
    ? confirmation.action.status
    : null;
  const summaryCards = [
    { title: "Total Requests", value: stats?.totalRequests, tone: "text-[#E54855]", icon: FileHeart },
    { title: "Pending Requests", value: count("pending"), tone: "text-amber-600", icon: Clock3 },
    { title: "In Progress Requests", value: count("inprogress"), tone: "text-blue-600", icon: LoaderCircle },
    { title: "Completed Requests", value: count("done"), tone: "text-emerald-600", icon: Check },
    { title: "Cancelled Requests", value: count("canceled"), tone: "text-rose-600", icon: X },
  ];

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <DashboardLayout title="All Donation Requests">
        <div className="mb-5">
          <h2 className="text-2xl font-bold tracking-tight text-[#172B43]">All Donation Requests</h2>
          <p className="mt-1 text-sm text-slate-500">Manage, monitor and control all blood donation requests.</p>
        </div>

        <section aria-label="Donation request statistics" className="mb-5">
          <div className="mb-3">
            <h3 className="font-bold text-[#172B43]">Request overview</h3>
            <p className="mt-1 text-xs text-slate-500">Quick totals by request status; these cards summarize requests and do not filter the list.</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {summaryCards.map(({ title, value, tone, icon: Icon }) => (
              <article key={title} className="flex min-h-[92px] items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(23,43,67,0.03)]">
                <span className={`flex size-11 shrink-0 items-center justify-center rounded-full bg-slate-50 ${tone}`}><Icon className="size-5" aria-hidden="true" /></span>
                <div><p className="text-2xl font-bold leading-none text-[#172B43]">{value === undefined ? "—" : value.toLocaleString()}</p><p className="mt-1.5 text-xs text-slate-500">{title}</p></div>
              </article>
            ))}
          </div>
        </section>
        {statsError && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">{statsError}<button type="button" onClick={() => void loadStats()} className="ml-3 font-semibold underline">Retry statistics</button></p>}

        <section className="mb-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(23,43,67,0.03)] sm:p-5">
          <div className="mb-4">
            <h3 className="font-bold text-[#172B43]">Find donation requests</h3>
            <p className="mt-1 text-xs text-slate-500">Filter by request details. The date range below is when the request was created, not its scheduled donation date.</p>
          </div>
          <form onSubmit={searchRequests} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <label className="relative block">
              <span className="sr-only">Search by recipient or requester</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input value={draftFilters.search} onChange={(event) => updateDraft("search", event.target.value)} placeholder="Search recipient or requester name/email" className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#E54855] focus:ring-2 focus:ring-[#E54855]/10" />
            </label>
            <label><span className="sr-only">Filter by blood group</span><select value={draftFilters.bloodGroup} onChange={(event) => updateDraft("bloodGroup", event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#172B43] outline-none focus:border-[#E54855]"><option value="">All Blood Groups</option>{bloodGroups.map((group) => <option key={group}>{group}</option>)}</select></label>
            <label><span className="sr-only">Filter by status</span><select value={draftFilters.status} onChange={(event) => updateDraft("status", event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#172B43] outline-none focus:border-[#E54855]"><option value="">All Statuses</option>{statuses.map((status) => <option key={status} value={status}>{statusLabel[status]}</option>)}</select></label>
            <SearchableDropdown
              label="District"
              value={draftFilters.district}
              options={districtOptions}
              placeholder="All districts - search"
              required={false}
              onSelect={(district) => updateDraft("district", district)}
            />
            <label className="block text-xs font-medium text-slate-600">Request created from
              <input aria-label="Request created from" type="date" value={draftFilters.startDate} max={draftFilters.endDate || undefined} onChange={(event) => updateDraft("startDate", event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#172B43] outline-none focus:border-[#E54855]" />
            </label>
            <label className="block text-xs font-medium text-slate-600">Request created through
              <input aria-label="Request created through" type="date" value={draftFilters.endDate} min={draftFilters.startDate || undefined} onChange={(event) => updateDraft("endDate", event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#172B43] outline-none focus:border-[#E54855]" />
            </label>
            <div className="flex gap-2 sm:col-span-2 xl:col-span-3">
              <button type="submit" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#E11D3F] px-4 text-sm font-semibold text-white hover:bg-[#c81937]"><Search className="size-4" />Search</button>
              <button type="button" onClick={resetFilters} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50"><RotateCcw className="size-4" />Reset</button>
            </div>
          </form>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(23,43,67,0.035)]">
          <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div><h3 className="font-bold text-[#172B43]">Donation requests</h3><p className="mt-1 text-xs text-slate-500">Showing real requests from the database.</p></div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-slate-500">Status
                <select
                  aria-label="Filter donation requests by status"
                  value={filters.status}
                  onChange={(event) => {
                    const status = event.target.value;
                    setDraftFilters((current) => ({ ...current, status }));
                    setFilters((current) => ({ ...current, status }));
                    setPage(1);
                  }}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm text-[#172B43]"
                >
                  <option value="">All Statuses</option>
                  {statuses.map((status) => <option key={status} value={status}>{statusLabel[status]}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-500">Rows per page<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm text-[#172B43]"><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option></select></label>
            </div>
          </div>
          {error && <div className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}<button type="button" onClick={() => void loadRequests()} className="ml-3 font-semibold underline">Retry</button></div>}
          <div className="p-4 sm:p-5">
            {loading ? (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-64 animate-pulse rounded-xl bg-slate-100" />)}
              </div>
            ) : requests.length ? (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {requests.map((request, index) => (
                  <article key={request.id} className="flex flex-col overflow-visible rounded-xl border border-slate-200 bg-white transition hover:border-blue-200 hover:shadow-md">
                    <button
                      type="button"
                      onClick={() => setViewing(request)}
                      aria-label={`View ${request.recipientName || "request"} details`}
                      className="block w-full flex-1 rounded-t-xl p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E54855]"
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block truncate text-base font-bold text-[#172B43]">{request.recipientName || "Blood recipient"}</span>
                          <span className="mt-1 block text-xs text-slate-500">Request #{(page - 1) * pageSize + index + 1}</span>
                        </span>
                        <StatusBadge status={request.status} />
                      </span>
                      <span className="mt-4 flex items-center gap-2">
                        <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">{request.bloodGroup}</span>
                        <span className="text-xs text-slate-500">{request.units} units</span>
                      </span>
                      <span className="mt-4 grid gap-3 text-sm">
                        <span>
                          <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">Hospital</span>
                          <span className="mt-0.5 block truncate font-medium text-[#172B43]">{request.hospitalName || "Not specified"}</span>
                        </span>
                        <span>
                          <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">Location</span>
                          <span className="mt-0.5 flex items-center gap-1 truncate font-medium text-[#172B43]"><MapPin className="size-3.5 shrink-0 text-slate-400" />{[request.upazila, request.district].filter(Boolean).join(", ") || "Not specified"}</span>
                        </span>
                        <span className="grid grid-cols-2 gap-3">
                          <span>
                            <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">Donation date</span>
                            <span className="mt-0.5 block font-medium text-[#172B43]">{formatDate(request.donationDate)}</span>
                          </span>
                          <span>
                            <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">Donation time</span>
                            <span className="mt-0.5 block font-medium text-[#172B43]">{request.donationTime || "Not specified"}</span>
                          </span>
                        </span>
                        <span>
                          <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">Requester</span>
                          <span className="mt-0.5 block truncate font-medium text-[#172B43]">{request.requesterName || "Not specified"}</span>
                        </span>
                        <span>
                          <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">Created at</span>
                          <span className="mt-0.5 block font-medium text-[#172B43]">{formatCreatedDate(request.createdAt)}</span>
                        </span>
                      </span>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-700">View details <ChevronRight className="size-3.5" /></span>
                    </button>
                    <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
                      <span className="text-xs text-slate-500">Request actions</span>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button type="button" onClick={() => setEditing(request)} aria-label={`Edit ${request.recipientName || "request"}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-blue-200 px-2 text-xs font-medium text-blue-700 hover:bg-blue-50"><Pencil className="size-3.5" />Edit</button>
                        {request.status === "pending" && <button type="button" onClick={() => setConfirmation({ request, action: { type: "status", status: "inprogress" } })} className="h-8 rounded-lg border border-blue-200 px-2 text-xs font-medium text-blue-700 hover:bg-blue-50">Move to In Progress</button>}
                        {request.status === "inprogress" && <button type="button" onClick={() => setConfirmation({ request, action: { type: "status", status: "done" } })} className="h-8 rounded-lg border border-emerald-200 px-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50">Mark completed</button>}
                        {(request.status === "pending" || request.status === "inprogress") && <button type="button" onClick={() => setConfirmation({ request, action: { type: "status", status: "canceled" } })} className="h-8 rounded-lg border border-rose-200 px-2 text-xs font-medium text-rose-700 hover:bg-rose-50">Cancel</button>}
                        <button type="button" onClick={() => setConfirmation({ request, action: { type: "delete" } })} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-200 px-2 text-xs font-medium text-red-700 hover:bg-red-50"><Trash2 className="size-3.5" />Delete</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center">
                <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400"><Droplet className="size-5" /></span>
                <p className="mt-3 text-sm font-semibold text-[#172B43]">No donation requests found</p>
                <p className="mt-1 text-xs text-slate-500">Adjust your search or filters and try again.</p>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">Showing {total ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, total)} of {total} requests</p>
            <div className="flex items-center gap-2"><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || loading} aria-label="Previous page" className="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronLeft className="size-4" /></button><span className="px-2 text-xs font-medium text-slate-500">Page {page} of {totalPages}</span><button type="button" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={page >= totalPages || loading} aria-label="Next page" className="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronRight className="size-4" /></button></div>
          </div>
        </section>

        <Dialog open={Boolean(viewing || editing)} onOpenChange={(open) => { if (!open) { setViewing(null); setEditing(null); } }}>
          {(viewing || editing) && <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto p-0">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
              <div><DialogTitle>{editing ? "Edit donation request" : "Request details"}</DialogTitle><DialogDescription className="mt-1 text-xs">Request #{(editing || viewing)?.id}</DialogDescription></div>
              <DialogClose render={<button type="button" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close dialog" />}><X className="size-4" /></DialogClose>
            </div>
            {editing ? <form onSubmit={saveRequest} key={editing.id} className="space-y-4 p-5">
              <p className="text-xs text-slate-500">The existing API ignores blank optional fields, so leaving one empty will keep its current value.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-semibold text-slate-600">Recipient name<input name="recipientName" maxLength={150} defaultValue={editing.recipientName || ""} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600">Blood group<select name="bloodGroup" required defaultValue={editing.bloodGroup} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]">{bloodGroups.map((group) => <option key={group}>{group}</option>)}</select></label>
                <label className="text-xs font-semibold text-slate-600">Units<input name="units" type="number" min={1} step={1} required defaultValue={editing.units} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600">Division<input name="division" maxLength={100} defaultValue={editing.division || ""} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600">District<input name="district" required maxLength={100} defaultValue={editing.district} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600">Upazila<input name="upazila" required maxLength={100} defaultValue={editing.upazila} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600">Hospital name<input name="hospitalName" maxLength={200} defaultValue={editing.hospitalName || ""} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600">Donation date<input name="donationDate" type="date" defaultValue={editing.donationDate?.slice(0, 10)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600">Donation time<input name="donationTime" type="time" defaultValue={editing.donationTime} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Contact number<input name="contactNumber" maxLength={30} defaultValue={editing.contactNumber || ""} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Address<input name="address" maxLength={500} defaultValue={editing.address || ""} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-[#172B43]" /></label>
                <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Request message<textarea name="requestMessage" maxLength={1000} defaultValue={editing.requestMessage || ""} rows={3} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-[#172B43]" /></label>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600">Cancel</button><button disabled={saving} type="submit" className="inline-flex items-center gap-2 rounded-lg bg-[#E54855] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving && <LoaderCircle className="size-4 animate-spin" />}{saving ? "Saving..." : "Save changes"}</button></div>
            </form> : viewing && <div className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2">
              <Detail label="Recipient" value={viewing.recipientName || "Not specified"} /><Detail label="Blood group / units" value={`${viewing.bloodGroup} · ${viewing.units} units`} /><Detail label="Hospital" value={viewing.hospitalName || "Not specified"} /><Detail label="Division" value={viewing.division || "Not specified"} /><Detail label="Location" value={[viewing.upazila, viewing.district].filter(Boolean).join(", ") || "Not specified"} /><Detail label="Donation date" value={formatDate(viewing.donationDate)} /><Detail label="Donation time" value={viewing.donationTime || "Not specified"} /><Detail label="Status" value={statusLabel[viewing.status]} /><Detail label="Requester" value={viewing.requesterName || "Not specified"} /><Detail label="Created at" value={formatCreatedDate(viewing.createdAt)} />
              {(viewing.donorSnapshot || viewing.donorName) && <div className="sm:col-span-2"><h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Donor information</h4><div className="grid gap-x-6 gap-y-4 sm:grid-cols-2"><Detail label="Donor name" value={viewing.donorSnapshot?.name || viewing.donorName || "Not specified"} />{viewing.donorSnapshot?.bloodGroup && <Detail label="Donor blood group" value={viewing.donorSnapshot.bloodGroup} />}{viewing.donorSnapshot?.district && <Detail label="Donor district" value={viewing.donorSnapshot.district} />}{viewing.donorSnapshot?.upazila && <Detail label="Donor upazila" value={viewing.donorSnapshot.upazila} />}</div></div>}
              {viewing.contactNumber && <Detail label="Contact number" value={viewing.contactNumber} />}{viewing.address && <Detail label="Address" value={viewing.address} />}{viewing.requestMessage && <Detail label="Request message" value={viewing.requestMessage} />}
            </div>}
          </DialogContent>}
        </Dialog>

        <ConfirmDialog
          open={confirmation !== null}
          onOpenChange={(open) => { if (!open && !confirming) setConfirmation(null); }}
          title={confirmation?.action.type === "delete" ? "Delete donation request?" : `Change request status to ${confirmationStatus ? statusLabel[confirmationStatus] : ""}?`}
          description={confirmation?.action.type === "delete"
            ? `This will permanently delete the request for ${confirmation.request.recipientName || "this recipient"}.`
            : `Change the request for ${confirmation?.request.recipientName || "this recipient"} from ${confirmation ? statusLabel[confirmation.request.status] : ""} to ${confirmationStatus ? statusLabel[confirmationStatus] : ""}?`}
          confirmLabel={confirmation?.action.type === "delete" ? "Delete request" : "Update status"}
          destructive={confirmation?.action.type === "delete" || (confirmation?.action.type === "status" && confirmation.action.status === "canceled")}
          pending={confirming}
          onConfirm={() => void confirmAction()}
        />
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-medium text-[#172B43]">{value}</p></div>;
}
