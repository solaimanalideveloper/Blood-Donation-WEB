"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Search,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";
import { toast } from "react-toastify";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAuth } from "@/hooks/useAuth";
import { ApiError, api } from "@/lib/api";

type AccountStatus = "active" | "blocked";
type Role = "donor" | "recipient" | "hospital" | "volunteer" | "admin";

interface ManagedUser {
  id: string;
  name: string | null;
  email: string;
  avatarUrl?: string | null;
  role: Role;
  status: AccountStatus;
  createdAt: string;
}

const roleTone: Record<Role, string> = {
  donor: "bg-rose-50 text-[#C43643]",
  recipient: "bg-violet-50 text-violet-700",
  hospital: "bg-cyan-50 text-cyan-700",
  volunteer: "bg-amber-50 text-amber-800",
  admin: "bg-indigo-50 text-indigo-700",
};

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<"all" | AccountStatus>("all");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    target: ManagedUser;
    updates: { status?: AccountStatus; role?: Role };
    description: string;
  } | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<ManagedUser[]>("/users", {
        page,
        limit: 10,
        ...(status === "all" ? {} : { status }),
        ...(query ? { search: query } : {}),
      });
      setUsers(response.data ?? []);
      setTotal(response.meta?.total ?? 0);
      setTotalPages(Math.max(1, response.meta?.totalPages ?? 1));
    } catch (loadError) {
      setError(loadError instanceof ApiError || loadError instanceof Error
        ? loadError.message
        : "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }, [page, query, status]);

  useEffect(() => { void loadUsers(); }, [loadUsers]);

  const updateUser = async (
    target: ManagedUser,
    updates: { status?: AccountStatus; role?: Role },
  ) => {
    if (target.id === currentUser?.id && updates.role) {
      toast.error("You cannot change your own role.");
      return;
    }
    setUpdating(true);
    try {
      await api.patch(`/users/${target.id}`, updates);
      toast.success("User updated successfully.");
      setPendingAction(null);
      await loadUsers();
    } catch (actionError) {
      toast.error(actionError instanceof ApiError || actionError instanceof Error
        ? actionError.message
        : "Unable to update this user.");
    } finally {
      setUpdating(false);
    }
  };

  const confirmUserUpdate = () => {
    if (!pendingAction) return;
    void updateUser(pendingAction.target, pendingAction.updates);
  };

  const confirmLabel = pendingAction?.updates.role === "volunteer"
    ? "Make Volunteer"
    : pendingAction?.updates.role === "donor"
      ? "Make User"
      : pendingAction?.updates.role === "admin"
        ? "Make Admin"
        : pendingAction?.updates.status === "blocked"
          ? "Block User"
          : "Unblock User";

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <DashboardLayout title="All Users">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm text-slate-500">Review accounts and manage access across LifeDrop.</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#172B43]">User management</h2>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-500 shadow-sm">
            <UsersRound className="size-4 text-[#E54855]" />
            <span><strong className="text-[#172B43]">{total.toLocaleString()}</strong> accounts</span>
          </div>
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(23,43,67,0.035)]">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <label className="relative block w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or email" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-3 text-sm text-[#172B43] outline-none transition placeholder:text-slate-400 focus:border-[#E54855] focus:bg-white focus:ring-4 focus:ring-[#E54855]/10" />
            </label>
            <div className="flex rounded-xl bg-slate-100 p-1" role="group" aria-label="Filter users by status">
              {(["all", "active", "blocked"] as const).map((filter) => (
                <button key={filter} type="button" onClick={() => { setStatus(filter); setPage(1); }} aria-pressed={status === filter} className={`min-h-9 rounded-lg px-3.5 text-xs font-semibold capitalize ${status === filter ? "bg-white text-[#172B43] shadow-sm" : "text-slate-500 hover:text-[#172B43]"}`}>{filter}</button>
              ))}
            </div>
          </div>

          {error && <div className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}<button type="button" onClick={() => void loadUsers()} className="ml-3 font-semibold underline">Retry</button></div>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-400">
                <tr><th className="px-5 py-3.5 font-semibold">User</th><th className="px-4 py-3.5 font-semibold">Role</th><th className="px-4 py-3.5 font-semibold">Status</th><th className="px-4 py-3.5 font-semibold">Joined</th><th className="px-5 py-3.5 text-right font-semibold">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? Array.from({ length: 5 }, (_, index) => (
                  <tr key={index}><td colSpan={5} className="px-5 py-3"><div className="h-12 animate-pulse rounded-lg bg-slate-50" /></td></tr>
                )) : users.map((member) => (
                  <tr key={member.id} className="transition hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#172B43] text-xs font-bold text-white" style={member.avatarUrl ? { backgroundImage: `url("${member.avatarUrl}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>{member.avatarUrl ? "" : (member.name?.[0] || member.email[0]).toUpperCase()}</span>
                        <span className="min-w-0"><span className="block truncate text-sm font-semibold text-[#172B43]">{member.name || "LifeDrop member"}{member.id === currentUser?.id && <span className="ml-2 text-[10px] font-medium text-slate-400">(you)</span>}</span><span className="block truncate text-xs text-slate-500">{member.email}</span></span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5"><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${roleTone[member.role]}`}>{member.role}</span></td>
                    <td className="px-4 py-3.5"><span className={`inline-flex items-center gap-1.5 text-xs font-medium ${member.status === "active" ? "text-emerald-700" : "text-slate-500"}`}><span className={`size-1.5 rounded-full ${member.status === "active" ? "bg-emerald-500" : "bg-slate-400"}`} />{member.status}</span></td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">{new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(new Date(member.createdAt))}</td>
                    <td className="px-5 py-3.5 text-right">
                      <details className="relative inline-block text-left">
                        <summary className="flex size-9 cursor-pointer list-none items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#172B43]" aria-label={`Actions for ${member.name || member.email}`}><MoreHorizontal className="size-5" /></summary>
                        <div className="absolute right-0 z-20 mt-1 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                          <button type="button" onClick={() => setPendingAction({ target: member, updates: { role: "volunteer" }, description: "Change this account to the Volunteer role" })} disabled={member.role === "volunteer" || member.id === currentUser?.id} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><UserRound className="size-4" />Make Volunteer</button>
                          {member.role === "volunteer" && <button type="button" onClick={() => setPendingAction({ target: member, updates: { role: "donor" }, description: "Return this Volunteer to the standard Donor role" })} className="w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">Make User</button>}
                          <button type="button" onClick={() => setPendingAction({ target: member, updates: { role: "admin" }, description: "Grant administrator access to this account" })} disabled={member.role === "admin" || member.id === currentUser?.id} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><ShieldCheck className="size-4" />Make Admin</button>
                          <div className="my-1 border-t border-slate-100" />
                          <button type="button" onClick={() => setPendingAction({ target: member, updates: { status: member.status === "active" ? "blocked" : "active" }, description: member.status === "active" ? "Block access for this account" : "Restore access for this account" })} disabled={member.id === currentUser?.id} className="w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">{member.status === "active" ? "Block user" : "Unblock user"}</button>
                        </div>
                      </details>
                    </td>
                  </tr>
                ))}
                {!loading && !users.length && <tr><td colSpan={5} className="px-5 py-16 text-center"><span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400"><Search className="size-5" /></span><p className="mt-3 text-sm font-semibold text-[#172B43]">No users found</p><p className="mt-1 text-xs text-slate-500">Try a different search or status filter.</p></td></tr>}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">Showing {total ? (page - 1) * 10 + 1 : 0}–{Math.min(page * 10, total)} of {total} users</p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || loading} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronLeft className="size-4" />Previous</button>
              <span className="px-2 text-xs font-medium text-slate-500">Page {page} of {totalPages}</span>
              <button type="button" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={page >= totalPages || loading} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40">Next<ChevronRight className="size-4" /></button>
            </div>
          </div>
        </section>
        <ConfirmDialog
          open={pendingAction !== null}
          onOpenChange={(open) => { if (!open && !updating) setPendingAction(null); }}
          title={`${confirmLabel}?`}
          description={pendingAction ? `${pendingAction.description} for ${pendingAction.target.name || pendingAction.target.email}?` : ""}
          confirmLabel={confirmLabel}
          destructive={pendingAction?.updates.status === "blocked"}
          pending={updating}
          onConfirm={confirmUserUpdate}
        />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
