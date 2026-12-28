"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  Search,
  ShieldCheck,
  UserCheck,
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
type RoleFilter = "all" | Role;
type StatusFilter = "all" | AccountStatus;

interface ManagedUser {
  id: string;
  name: string | null;
  email: string;
  avatarUrl?: string | null;
  role: Role;
  status: AccountStatus;
  createdAt: string;
}

interface UserCounts {
  total: number;
  active: number;
  blocked: number;
  admins: number;
}

interface UserUpdate {
  status?: AccountStatus;
  role?: Role;
}

interface PendingAction {
  target: ManagedUser;
  updates: UserUpdate;
  description: string;
}

const roles: Role[] = ["donor", "recipient", "hospital", "volunteer", "admin"];
const pageSize = 10;

const roleTone: Record<Role, string> = {
  donor: "bg-blue-50 text-blue-700 ring-blue-600/10",
  recipient: "bg-violet-50 text-violet-700 ring-violet-600/10",
  hospital: "bg-purple-50 text-purple-700 ring-purple-600/10",
  volunteer: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
  admin: "bg-rose-50 text-rose-700 ring-rose-600/10",
};

function getTotal(response: { meta?: { total: number } }) {
  if (!response.meta) {
    throw new Error("The API did not return user totals.");
  }
  return response.meta.total;
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError || error instanceof Error ? error.message : fallback;
}

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [counts, setCounts] = useState<UserCounts | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleInput, setRoleInput] = useState<RoleFilter>("all");
  const [role, setRole] = useState<RoleFilter>("all");
  const [statusInput, setStatusInput] = useState<StatusFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [updating, setUpdating] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listResponse, totalResponse, activeResponse, blockedResponse, adminResponse] =
        await Promise.all([
          api.get<ManagedUser[]>("/users", {
            page,
            limit: pageSize,
            ...(status === "all" ? {} : { status }),
            ...(role === "all" ? {} : { role }),
            ...(search ? { search } : {}),
          }),
          api.get<ManagedUser[]>("/users", { page: 1, limit: 1 }),
          api.get<ManagedUser[]>("/users", { page: 1, limit: 1, status: "active" }),
          api.get<ManagedUser[]>("/users", { page: 1, limit: 1, status: "blocked" }),
          api.get<ManagedUser[]>("/users", { page: 1, limit: 1, role: "admin" }),
        ]);

      if (!Array.isArray(listResponse.data)) {
        throw new Error("The API returned an invalid user list.");
      }

      setUsers(listResponse.data);
      setTotal(getTotal(listResponse));
      setTotalPages(Math.max(1, listResponse.meta?.totalPages ?? 1));
      setCounts({
        total: getTotal(totalResponse),
        active: getTotal(activeResponse),
        blocked: getTotal(blockedResponse),
        admins: getTotal(adminResponse),
      });
    } catch (loadError) {
      setUsers([]);
      setTotal(0);
      setCounts(null);
      setError(errorMessage(loadError, "Unable to load users."));
    } finally {
      setLoading(false);
    }
  }, [page, role, search, status]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const applyFilters = () => {
    setSearch(searchInput.trim());
    setRole(roleInput);
    setStatus(statusInput);
    setPage(1);
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setRoleInput("all");
    setRole("all");
    setStatusInput("all");
    setStatus("all");
    setPage(1);
  };

  const updateUser = async (target: ManagedUser, updates: UserUpdate) => {
    if (target.id === currentUser?.id && updates.status === "blocked") {
      toast.error("You cannot block your own account.");
      return;
    }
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
      toast.error(errorMessage(actionError, "Unable to update this user."));
    } finally {
      setUpdating(false);
    }
  };

  const confirmLabel = pendingAction?.updates.role
    ? `Change to ${pendingAction.updates.role}`
    : pendingAction?.updates.status === "blocked"
      ? "Block User"
      : "Unblock User";

  const firstUser = total > 0 ? (page - 1) * pageSize + 1 : 0;
  const lastUser = Math.min(page * pageSize, total);

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <DashboardLayout title="User Management">
        <div className="mb-6 flex flex-col gap-1">
          <h2 className="text-2xl font-bold tracking-tight text-[#172B43]">User Management</h2>
          <p className="text-sm text-slate-500">Manage all users, roles and account status.</p>
        </div>

        <section aria-label="User statistics" className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total Users", value: counts?.total, Icon: UsersRound, tone: "bg-blue-50 text-blue-600" },
            { label: "Active Users", value: counts?.active, Icon: UserCheck, tone: "bg-emerald-50 text-emerald-600" },
            { label: "Blocked Users", value: counts?.blocked, Icon: Ban, tone: "bg-rose-50 text-rose-600" },
            { label: "Total Admins", value: counts?.admins, Icon: ShieldCheck, tone: "bg-violet-50 text-violet-600" },
          ].map(({ label, value, Icon, tone }) => (
            <article key={label} className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_rgba(23,43,67,0.035)]">
              <span className={`flex size-12 shrink-0 items-center justify-center rounded-full ${tone}`}>
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-2xl font-bold tracking-tight text-[#172B43]">
                  {loading
                    ? <span className="inline-block h-7 w-14 animate-pulse rounded bg-slate-100" />
                    : value === undefined ? "—" : value.toLocaleString()}
                </p>
                <p className="mt-0.5 text-sm text-slate-500">{label}</p>
              </div>
            </article>
          ))}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(23,43,67,0.035)]">
          <form
            className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1fr)_180px_170px_auto_auto]"
            onSubmit={(event) => {
              event.preventDefault();
              applyFilters();
            }}
          >
            <label className="relative block">
              <span className="sr-only">Search by name or email</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by name or email..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm text-[#172B43] outline-none transition placeholder:text-slate-400 focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10"
              />
            </label>
            <label>
              <span className="sr-only">Filter by role</span>
              <select
                value={roleInput}
                onChange={(event) => setRoleInput(event.target.value as RoleFilter)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#172B43] outline-none focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10"
              >
                <option value="all">All Roles</option>
                {roles.map((item) => <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by account status</span>
              <select
                value={statusInput}
                onChange={(event) => setStatusInput(event.target.value as StatusFilter)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#172B43] outline-none focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="blocked">Blocked</option>
              </select>
            </label>
            <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#C43643] px-5 text-sm font-semibold text-white transition hover:bg-[#a92b37] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C43643]">
              <Search className="size-4" aria-hidden="true" />Search
            </button>
            <button type="button" onClick={resetFilters} className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C43643]">
              Reset
            </button>
          </form>

          {error && (
            <div className="m-4 flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between" role="alert">
              <span>{error}</span>
              <button type="button" onClick={() => void loadUsers()} className="shrink-0 font-semibold underline">Retry</button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-slate-50/80 text-xs text-[#172B43]">
                <tr>
                  <th scope="col" className="w-14 px-5 py-4 font-semibold">#</th>
                  <th scope="col" className="px-4 py-4 font-semibold">User</th>
                  <th scope="col" className="px-4 py-4 font-semibold">Email</th>
                  <th scope="col" className="px-4 py-4 font-semibold">Role</th>
                  <th scope="col" className="px-4 py-4 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-4 font-semibold">Joined At</th>
                  <th scope="col" className="px-5 py-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? Array.from({ length: 5 }, (_, index) => (
                  <tr key={index}>
                    <td colSpan={7} className="px-5 py-3"><div className="h-12 animate-pulse rounded-lg bg-slate-50" /></td>
                  </tr>
                )) : users.map((member, index) => {
                  const isCurrentUser = member.id === currentUser?.id;
                  const displayName = member.name?.trim() || "LifeDrop member";
                  const avatarInitial = displayName[0]?.toUpperCase() || member.email[0]?.toUpperCase() || "?";
                  return (
                    <tr key={member.id} className="transition hover:bg-slate-50/60">
                      <td className="px-5 py-3.5 text-sm text-slate-500">{(page - 1) * pageSize + index + 1}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex min-w-48 items-center gap-3">
                          <span
                            className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#172B43] text-xs font-bold text-white"
                            style={member.avatarUrl ? { backgroundImage: `url("${member.avatarUrl}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
                            aria-hidden="true"
                          >{member.avatarUrl ? "" : avatarInitial}</span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-[#172B43]">{displayName}{isCurrentUser && <span className="ml-1.5 text-xs font-normal text-slate-400">(you)</span>}</span>
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-600">{member.email}</td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${roleTone[member.role]}`}>{member.role}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${member.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                          <span className={`size-1.5 rounded-full ${member.status === "active" ? "bg-emerald-500" : "bg-red-500"}`} />
                          {member.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-sm text-slate-600">
                        {new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(new Date(member.createdAt))}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <details className="relative inline-block text-left">
                          <summary className="inline-flex min-h-9 cursor-pointer list-none items-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                            Manage
                          </summary>
                          <div className="absolute right-0 z-20 mt-1 max-h-72 w-52 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                            <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Change role</p>
                            {roles.filter((item) => item !== member.role).map((nextRole) => (
                              <button
                                key={nextRole}
                                type="button"
                                disabled={isCurrentUser}
                                onClick={() => setPendingAction({
                                  target: member,
                                  updates: { role: nextRole },
                                  description: `Change this account's role to ${nextRole}`,
                                })}
                                className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium capitalize text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                              >{nextRole}</button>
                            ))}
                            <div className="my-1 border-t border-slate-100" />
                            <button
                              type="button"
                              disabled={isCurrentUser}
                              onClick={() => setPendingAction({
                                target: member,
                                updates: { status: member.status === "active" ? "blocked" : "active" },
                                description: member.status === "active" ? "Block access for this account" : "Restore access for this account",
                              })}
                              className={`w-full rounded-lg px-3 py-2 text-left text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${member.status === "active" ? "text-amber-700 hover:bg-amber-50" : "text-emerald-700 hover:bg-emerald-50"}`}
                            >{member.status === "active" ? "Block user" : "Unblock user"}</button>
                          </div>
                        </details>
                      </td>
                    </tr>
                  );
                })}
                {!loading && !error && !users.length && (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400"><Search className="size-5" aria-hidden="true" /></span>
                      <p className="mt-3 text-sm font-semibold text-[#172B43]">No users found</p>
                      <p className="mt-1 text-xs text-slate-500">Try changing your search or filters.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">Showing {firstUser}–{lastUser} of {total} users</p>
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                aria-label="Previous page"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page <= 1 || loading}
                className="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              ><ChevronLeft className="size-4" /></button>
              <span className="min-w-20 text-center text-xs font-medium text-slate-600">Page {page} of {totalPages}</span>
              <button
                type="button"
                aria-label="Next page"
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={page >= totalPages || loading}
                className="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              ><ChevronRight className="size-4" /></button>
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
          onConfirm={() => {
            if (pendingAction) void updateUser(pendingAction.target, pendingAction.updates);
          }}
        />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
