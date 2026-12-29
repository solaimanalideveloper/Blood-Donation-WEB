"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, LoaderCircle, Mail, RefreshCw } from "lucide-react";
import { toast } from "react-toastify";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import type { ApiMeta } from "@/lib/api";
import type { ContactMessage } from "@/lib/contact";

type ContactStatus = ContactMessage["status"];
type StatusFilter = ContactStatus | "all";

const STATUS_LABELS: Record<ContactStatus, string> = {
  new: "New",
  read: "Read",
  resolved: "Resolved",
};

const STATUS_CLASSES: Record<ContactStatus, string> = {
  new: "bg-amber-50 text-amber-800 ring-amber-600/20",
  read: "bg-blue-50 text-blue-800 ring-blue-600/20",
  resolved: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
};

function ContactManagement() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<ApiMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadMessages = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const response = await api.getProtected<ContactMessage[]>("/contact", {
        page,
        limit: 10,
        status: statusFilter === "all" ? undefined : statusFilter,
      });
      setMessages(response.data ?? []);
      setMeta(response.meta ?? null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not load contact messages.";
      setLoadError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const changeFilter = (value: StatusFilter) => {
    setStatusFilter(value);
    setPage(1);
  };

  const updateStatus = async (item: ContactMessage, status: ContactStatus) => {
    setUpdatingId(item.id);
    try {
      await api.patchProtected(`/contact/${item.id}/status`, { status });
      toast.success(`Message marked ${STATUS_LABELS[status].toLowerCase()}.`);
      setSelected((current) => current?.id === item.id ? { ...current, status } : current);
      await loadMessages();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update message status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <DashboardLayout title="Contact Messages">
        <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold text-[#C43643]">Inbox</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Contact messages</h1>
              <p className="mt-2 text-sm text-slate-500">Review incoming messages and track their resolution.</p>
            </div>
            <div className="flex items-center gap-3">
              <label htmlFor="contact-status-filter" className="text-sm font-medium text-slate-600">Status</label>
              <select id="contact-status-filter" value={statusFilter} onChange={(event) => changeFilter(event.target.value as StatusFilter)} className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-crimson-600 focus:ring-2 focus:ring-crimson-100">
                <option value="all">All messages</option>
                <option value="new">New</option>
                <option value="read">Read</option>
                <option value="resolved">Resolved</option>
              </select>
              <button type="button" onClick={() => void loadMessages()} disabled={isLoading} aria-label="Refresh messages" className="inline-flex size-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50">
                <RefreshCw className={`size-4 ${isLoading ? "animate-spin" : ""}`} aria-hidden="true" />
              </button>
            </div>
          </div>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {isLoading ? (
              <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-500" role="status">
                <LoaderCircle className="size-5 animate-spin text-crimson-700" aria-hidden="true" />
                Loading contact messages...
              </div>
            ) : loadError ? (
              <div className="flex min-h-56 flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-sm text-red-700" role="alert">{loadError}</p>
                <button type="button" onClick={() => void loadMessages()} className="rounded-lg bg-crimson-700 px-4 py-2 text-sm font-semibold text-white hover:bg-crimson-800">Try again</button>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex min-h-56 flex-col items-center justify-center p-6 text-center">
                <Mail className="size-8 text-slate-300" aria-hidden="true" />
                <p className="mt-3 font-semibold text-slate-800">No contact messages found</p>
                <p className="mt-1 text-sm text-slate-500">{statusFilter === "all" ? "Submitted messages will appear here." : `There are no ${STATUS_LABELS[statusFilter].toLowerCase()} messages.`}</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-4 font-semibold">Sender</th>
                        <th className="px-5 py-4 font-semibold">Subject</th>
                        <th className="px-5 py-4 font-semibold">Message preview</th>
                        <th className="px-5 py-4 font-semibold">Submitted</th>
                        <th className="px-5 py-4 font-semibold">Status</th>
                        <th className="px-5 py-4 font-semibold"><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {messages.map((item) => (
                        <tr key={item.id} className="align-top hover:bg-slate-50/70">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-900">{item.name}</p>
                            <a href={`mailto:${item.email}`} className="mt-1 block text-xs text-crimson-700 hover:underline">{item.email}</a>
                          </td>
                          <td className="max-w-52 px-5 py-4 font-medium text-slate-800">{item.subject}</td>
                          <td className="max-w-72 px-5 py-4 text-slate-600">
                            <p className="line-clamp-2 whitespace-pre-wrap">{item.message}</p>
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-slate-600">{new Date(item.createdAt).toLocaleString()}</td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STATUS_CLASSES[item.status]}`}>{STATUS_LABELS[item.status]}</span>
                          </td>
                          <td className="px-5 py-4">
                            <button type="button" onClick={() => setSelected(item)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-crimson-200 hover:text-crimson-700">
                              <Eye className="size-3.5" aria-hidden="true" /> View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {meta && meta.totalPages > 1 && (
                  <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-slate-500">Page {meta.page} of {meta.totalPages} · {meta.total} messages</p>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setPage((current) => current - 1)} disabled={page <= 1 || isLoading} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45">Previous</button>
                      <button type="button" onClick={() => setPage((current) => current + 1)} disabled={page >= meta.totalPages || isLoading} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45">Next</button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}>
          {selected && (
            <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <DialogTitle>{selected.subject}</DialogTitle>
                  <DialogDescription className="mt-1">Message from {selected.name} · {new Date(selected.createdAt).toLocaleString()}</DialogDescription>
                </div>
                <DialogClose render={<button type="button" className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100">Close</button>} />
              </div>
              <div className="mt-5 space-y-4">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sender</p>
                  <p className="mt-1 font-semibold text-slate-900">{selected.name}</p>
                  <a href={`mailto:${selected.email}`} className="mt-1 inline-block text-sm text-crimson-700 hover:underline">{selected.email}</a>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Full message</p>
                  <p className="mt-2 whitespace-pre-wrap break-words rounded-xl border border-slate-200 p-4 text-sm leading-7 text-slate-700">{selected.message}</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STATUS_CLASSES[selected.status]}`}>Status: {STATUS_LABELS[selected.status]}</span>
                  <div className="flex flex-wrap gap-2">
                    {selected.status === "new" && (
                      <button type="button" disabled={updatingId === selected.id} onClick={() => void updateStatus(selected, "read")} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Mark as read</button>
                    )}
                    {selected.status === "read" && (
                      <button type="button" disabled={updatingId === selected.id} onClick={() => void updateStatus(selected, "resolved")} className="rounded-lg bg-crimson-700 px-3 py-2 text-sm font-semibold text-white hover:bg-crimson-800 disabled:opacity-50">{updatingId === selected.id ? "Updating..." : "Mark resolved"}</button>
                    )}
                  </div>
                </div>
              </div>
            </DialogContent>
          )}
        </Dialog>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

export default function ContactManagementPage() {
  return <ContactManagement />;
}
