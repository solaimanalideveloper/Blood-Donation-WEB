"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ClipboardList,
  Droplet,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  UsersRound,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "react-toastify";

type RequestStatus = "pending" | "inprogress" | "done" | "canceled";

interface DashboardStats {
  requestsByStatus: Record<RequestStatus, number>;
  totalRequests: number;
  totalDonations: number;
  totalUnits: number;
  usersByRole: {
    donor: number;
    recipient: number;
    hospital: number;
    admin: number;
  };
  lowStockAlerts: number;
}

interface RecentRequest {
  id: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  units: number;
  status: RequestStatus;
  createdAt: string;
}

interface InventoryEntry {
  hospitalId: string;
  hospitalName: string;
  bloodGroup: string;
  units: number;
  expiryDate: string;
  lowStock: boolean;
}

interface DashboardData {
  stats: DashboardStats;
  totalUsers: number;
  requests: RecentRequest[];
  inventory: InventoryEntry[];
}

const STATUSES: Array<{
  key: RequestStatus;
  label: string;
  bar: string;
  badge: string;
}> = [
  { key: "pending", label: "Pending", bar: "bg-amber-500", badge: "bg-amber-50 text-amber-800" },
  { key: "inprogress", label: "In progress", bar: "bg-sky-500", badge: "bg-sky-50 text-sky-800" },
  { key: "done", label: "Completed", bar: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-800" },
  { key: "canceled", label: "Canceled", bar: "bg-slate-400", badge: "bg-slate-100 text-slate-700" },
];

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function getInitials(name?: string | null) {
  if (!name?.trim()) return "AD";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function AdminDashboard() {
  const { user, signOut } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const loadDashboard = useCallback(async (notifySuccess = false) => {
    setIsLoading(true);
    setError(null);
    try {
      const [statsResponse, usersResponse, requestsResponse, inventoryResponse] =
        await Promise.all([
          api.getProtected<DashboardStats>("/dashboard/stats"),
          api.getProtected<unknown[]>("/users", { page: 1, limit: 1 }),
          api.getProtected<RecentRequest[]>("/donation-requests", {
            page: 1,
            limit: 6,
            sortBy: "createdAt",
            sortOrder: "desc",
          }),
          api.getProtected<InventoryEntry[]>("/dashboard/inventory-summary"),
        ]);

      if (
        !statsResponse.data ||
        !usersResponse.meta ||
        !requestsResponse.data ||
        !requestsResponse.meta ||
        !inventoryResponse.data
      ) {
        throw new Error("The API returned incomplete dashboard data.");
      }

      setData({
        stats: statsResponse.data,
        totalUsers: usersResponse.meta.total,
        requests: requestsResponse.data,
        inventory: inventoryResponse.data.filter((entry) => entry.lowStock),
      });
      if (notifySuccess) toast.success("Admin overview refreshed.");
    } catch (loadError) {
      toast.error("Could not load admin dashboard data. See the page for details.");
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load admin dashboard data.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (signOutFailure) {
      toast.error(
        signOutFailure instanceof Error
          ? signOutFailure.message
          : "Unable to sign out.",
      );
    }
  };

  const statusTotal = data
    ? Object.values(data.stats.requestsByStatus).reduce((sum, count) => sum + count, 0)
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {isMobileNavOpen && (
        <button
          type="button"
          aria-label="Close admin navigation"
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setIsMobileNavOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          isMobileNavOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
          <span className="flex size-10 items-center justify-center rounded-xl bg-crimson-700 text-white">
            <Droplet className="size-5 fill-current" aria-hidden="true" />
          </span>
          <div>
            <p className="font-bold tracking-tight text-slate-950">BloodLink</p>
            <p className="text-xs text-slate-500">Administration</p>
          </div>
          <button
            type="button"
            className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close admin navigation"
            onClick={() => setIsMobileNavOpen(false)}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Admin dashboard navigation" className="flex-1 space-y-1 px-3 py-6">
          <a
            href="#overview"
            onClick={() => setIsMobileNavOpen(false)}
            className="flex items-center gap-3 rounded-lg bg-crimson-50 px-3 py-2.5 text-sm font-semibold text-crimson-800"
          >
            <LayoutDashboard className="size-4" aria-hidden="true" />
            Overview
          </a>
          <a
            href="#requests"
            onClick={() => setIsMobileNavOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"
          >
            <ClipboardList className="size-4" aria-hidden="true" />
            Recent requests
          </a>
          <a
            href="#inventory"
            onClick={() => setIsMobileNavOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"
          >
            <HeartPulse className="size-4" aria-hidden="true" />
            Low-stock inventory
          </a>
          <Link
            href="/search-donors"
            onClick={() => setIsMobileNavOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"
          >
            <Search className="size-4" aria-hidden="true" />
            Search donors
          </Link>
          <Link
            href="/dashboard/admin/hospitals"
            onClick={() => setIsMobileNavOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"
          >
            <HeartPulse className="size-4" aria-hidden="true" />
            Hospital management
          </Link>
        </nav>

        <div className="border-t border-slate-100 p-4">
          <Link href="/" className="text-sm font-medium text-slate-600 hover:text-crimson-700">
            Back to public site
          </Link>
        </div>
      </aside>

      <div className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open admin navigation"
                aria-expanded={isMobileNavOpen}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                onClick={() => setIsMobileNavOpen(true)}
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>
              <div className="hidden text-sm text-slate-500 sm:block">
                Admin <span className="mx-1 text-slate-300">/</span>
                <span className="font-semibold text-slate-800">Overview</span>
              </div>
              <p className="truncate text-sm font-semibold text-slate-800 sm:hidden">
                Admin overview
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="max-w-48 truncate text-sm font-semibold text-slate-900">
                  {user?.name || "Administrator"}
                </p>
                <p className="text-xs capitalize text-slate-500">{user?.role}</p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-full bg-crimson-100 text-sm font-bold text-crimson-800" aria-label="Administrator account">
                {getInitials(user?.name)}
              </span>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-crimson-200 hover:text-crimson-800"
              >
                <LogOut className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </div>
        </header>

        <main id="overview" className="mx-auto max-w-[1500px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-crimson-700">
                System overview
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Welcome back, {user?.name?.split(/\s+/)[0] || "Admin"}
              </h1>
              <p className="mt-2 max-w-2xl text-slate-600">
                Monitor donation requests and hospital inventory across the network.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadDashboard(true)}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-crimson-200 hover:text-crimson-800 disabled:cursor-wait disabled:opacity-60"
            >
              <Activity className="size-4" aria-hidden="true" />
              Refresh overview
            </button>
          </div>

          {error && (
            <div className="mb-6 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between" role="alert">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-700" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-red-900">
                    {data ? "Dashboard refresh failed" : "Dashboard data could not be loaded"}
                  </p>
                  <p className="mt-1 text-sm text-red-800">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void loadDashboard()}
                className="self-start rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-900 hover:bg-red-100 sm:self-auto"
              >
                Try again
              </button>
            </div>
          )}

          <section aria-label="System statistics" className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            {[
              { label: "Total users", value: data?.totalUsers, icon: UsersRound, detail: "Registered accounts", color: "bg-violet-50 text-violet-700" },
              { label: "Donation requests", value: data?.stats.totalRequests, icon: ClipboardList, detail: "Across all statuses", color: "bg-crimson-50 text-crimson-700" },
              { label: "Donations logged", value: data?.stats.totalDonations, icon: HeartPulse, detail: `${data?.stats.totalUnits ?? 0} units recorded`, color: "bg-emerald-50 text-emerald-700" },
              { label: "Low-stock alerts", value: data?.stats.lowStockAlerts, icon: AlertTriangle, detail: "At or below hospital thresholds", color: "bg-amber-50 text-amber-800" },
            ].map((stat) => (
              <article key={stat.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                    {isLoading ? (
                      <div className="mt-3 h-9 w-24 animate-pulse rounded-md bg-slate-100" aria-label={`Loading ${stat.label}`} />
                    ) : (
                      <p className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
                        {stat.value?.toLocaleString() ?? "—"}
                      </p>
                    )}
                  </div>
                  <span className={`flex size-11 items-center justify-center rounded-xl ${stat.color}`}>
                    <stat.icon className="size-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-4 text-xs text-slate-500">{stat.detail}</p>
              </article>
            ))}
          </section>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-950">Request status</h2>
                  <p className="mt-1 text-sm text-slate-500">System-wide breakdown from the dashboard API</p>
                </div>
                <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700">
                  {isLoading ? "—" : data ? `${statusTotal.toLocaleString()} total` : "Unavailable"}
                </span>
              </div>
              <div className="mt-6 space-y-5">
                {STATUSES.map((status) => {
                  const count = data?.stats.requestsByStatus[status.key] ?? 0;
                  const width = statusTotal > 0 ? (count / statusTotal) * 100 : 0;
                  return (
                    <div key={status.key}>
                      <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                        <span className="font-medium text-slate-700">{status.label}</span>
                        <span className="font-semibold tabular-nums text-slate-900">
                          {isLoading ? "—" : data ? count.toLocaleString() : "—"}
                        </span>
                      </div>
                      <div
                        className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                        role="img"
                        aria-label={`${status.label}: ${isLoading ? "loading" : data ? count : "unavailable"}`}
                      >
                        <div className={`h-full rounded-full transition-all ${status.bar}`} style={{ width: `${width}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                <a href="#requests" className="inline-flex items-center gap-2 text-sm font-semibold text-crimson-800 hover:text-crimson-900">
                  Review recent requests <ArrowRight className="size-4" aria-hidden="true" />
                </a>
                <Link href="/search-donors" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-crimson-800">
                  Search donors <ArrowDownRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </section>

            <section id="inventory" className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-950">Low-stock inventory</h2>
                  <p className="mt-1 text-sm text-slate-500">Inventory at or below its configured threshold</p>
                </div>
                <span className="flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
                  <AlertTriangle className="size-5" aria-hidden="true" />
                </span>
              </div>
              {isLoading ? (
                <div className="mt-5 space-y-3" aria-label="Loading inventory">
                  {[0, 1, 2].map((item) => <div key={item} className="h-16 animate-pulse rounded-lg bg-slate-100" />)}
                </div>
              ) : !data ? (
                <p className="mt-5 rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-600" role="status">
                  Inventory data is unavailable.
                </p>
              ) : data.inventory.length ? (
                <ul className="mt-5 divide-y divide-slate-100">
                  {data.inventory.slice(0, 5).map((item, index) => (
                    <li key={`${item.hospitalId}-${item.bloodGroup}-${index}`} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-crimson-50 text-sm font-bold text-crimson-800">
                          {item.bloodGroup}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">{item.hospitalName}</p>
                          <p className="text-xs text-slate-500">Expires {formatDate(item.expiryDate)}</p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900">
                        {item.units} {item.units === 1 ? "unit" : "units"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-5 rounded-lg border border-dashed border-slate-200 p-6 text-center">
                  <HeartPulse className="mx-auto size-6 text-emerald-600" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-slate-800">No low-stock inventory reported</p>
                  <p className="mt-1 text-xs text-slate-500">The API reports no entries at or below threshold.</p>
                </div>
              )}
              {data && data.inventory.length > 5 && (
                <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  Showing 5 of {data.inventory.length} low-stock entries.
                </p>
              )}
            </section>
          </div>

          <section id="requests" className="mt-6 scroll-mt-24 rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
              <div>
                <h2 className="text-lg font-bold text-slate-950">Recent donation requests</h2>
                <p className="mt-1 text-sm text-slate-500">Latest requests across all accounts</p>
              </div>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                {isLoading ? "Loading" : data ? `${data.requests.length} shown` : "Unavailable"}
              </span>
            </div>
            {isLoading ? (
              <div className="space-y-3 p-5" aria-label="Loading recent requests">
                {[0, 1, 2, 3].map((item) => <div key={item} className="h-12 animate-pulse rounded-md bg-slate-100" />)}
              </div>
            ) : !data ? (
              <p className="px-5 py-12 text-center text-sm text-slate-600" role="status">
                Request data is unavailable.
              </p>
            ) : data.requests.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-semibold">Blood group</th>
                      <th scope="col" className="px-5 py-3 font-semibold">Location</th>
                      <th scope="col" className="px-5 py-3 font-semibold">Units</th>
                      <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                      <th scope="col" className="px-5 py-3 font-semibold">Created</th>
                      <th scope="col" className="px-5 py-3 font-semibold"><span className="sr-only">Open</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.requests.map((request) => {
                      const status = STATUSES.find((item) => item.key === request.status);
                      return (
                        <tr key={request.id} className="transition hover:bg-slate-50">
                          <td className="whitespace-nowrap px-5 py-4">
                            <span className="rounded-md bg-crimson-50 px-2.5 py-1 font-bold text-crimson-800">{request.bloodGroup}</span>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-medium text-slate-800">{request.district}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{request.upazila}</p>
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-700">{request.units}</td>
                          <td className="whitespace-nowrap px-5 py-4">
                            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status?.badge ?? "bg-slate-100 text-slate-700"}`}>
                              {status?.label ?? request.status}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-slate-500">{formatDate(request.createdAt)}</td>
                          <td className="whitespace-nowrap px-5 py-4 text-right">
                            <Link
                              href={`/donation-requests/${request.id}`}
                              className="font-semibold text-crimson-800 hover:underline"
                            >
                              View
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="px-5 py-12 text-center">
                <ClipboardList className="mx-auto size-7 text-slate-400" aria-hidden="true" />
                <p className="mt-3 font-semibold text-slate-800">No donation requests yet</p>
                <p className="mt-1 text-sm text-slate-500">New requests will appear here when submitted.</p>
              </div>
            )}
          </section>

          <footer className="py-8 text-center text-xs text-slate-500">
            Blood Donation Application · Admin overview
          </footer>
        </main>
      </div>
    </div>
  );
}
