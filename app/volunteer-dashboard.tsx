"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  CircleAlert,
  CircleDollarSign,
  Clock3,
  Droplet,
  Eye,
  LoaderCircle,
  MapPin,
  RefreshCw,
  UsersRound,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { ApiError, api } from "@/lib/api";
import { reconcileRequestPage } from "@/lib/volunteer-request-pagination";

export type DonationStatus = "pending" | "inprogress" | "done" | "canceled";
export type TrendPeriod = "daily" | "weekly" | "monthly";

export interface DonationRequest {
  id: string;
  recipientName?: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  units: number;
  status: DonationStatus;
  canBeMarkedDone: boolean;
  donationDate?: string;
  donationTime?: string;
  createdAt: string;
}

interface VolunteerOverview {
  totalDonors: number;
  totalRequests: number;
  fundingByCurrency: Array<{ currency: string; total: number }>;
  period: TrendPeriod;
  trends: Array<{ date: string; count: number }>;
}

const statusLabel: Record<DonationStatus, string> = {
  pending: "Pending",
  inprogress: "In Progress",
  done: "Done",
  canceled: "Canceled",
};

const statusStyle: Record<DonationStatus, string> = {
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  inprogress: "bg-sky-50 text-sky-800 ring-sky-200",
  done: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  canceled: "bg-slate-100 text-slate-600 ring-slate-200",
};

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError || error instanceof Error ? error.message : fallback;
}

function formatDonationDate(request: DonationRequest) {
  const date = request.donationDate
    ? new Date(`${request.donationDate.slice(0, 10)}T00:00:00`)
    : new Date(request.createdAt);
  if (Number.isNaN(date.getTime())) return "Date not set";
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function StatusBadge({ status }: { status: DonationStatus }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyle[status]}`}>
      {statusLabel[status]}
    </span>
  );
}

function StatCard({
  title,
  value,
  detail,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  detail: string;
  icon: typeof UsersRound;
  tone: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(23,43,67,0.04)] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 break-words text-2xl font-bold tracking-tight text-[#172B43] sm:text-[28px]">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

function TrendChart({
  trends,
  period,
}: {
  trends: VolunteerOverview["trends"];
  period: TrendPeriod;
}) {
  const width = 720;
  const height = 220;
  const paddingX = 28;
  const top = 16;
  const bottom = 24;
  const graphHeight = height - top - bottom;
  const slotWidth = (width - paddingX * 2) / trends.length;
  const barWidth = Math.min(38, slotWidth * 0.48);
  const maxCount = Math.max(1, ...trends.map((trend) => trend.count));
  const dateLabel = (value: string) => {
    const date = new Date(value);
    if (period === "monthly") {
      return new Intl.DateTimeFormat("en", { month: "short", timeZone: "Asia/Dhaka" }).format(date);
    }
    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      timeZone: "Asia/Dhaka",
    }).format(date);
  };

  return (
    <div>
      <div className="overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-48 w-full sm:h-56"
          role="img"
          aria-label={`${period} donation request counts over time`}
        >
          {[0, 0.5, 1].map((fraction) => {
            const y = top + graphHeight * fraction;
            return (
              <line
                key={fraction}
                x1={paddingX}
                x2={width - paddingX}
                y1={y}
                y2={y}
                stroke="#E8EDF2"
                strokeDasharray={fraction === 1 ? undefined : "4 5"}
              />
            );
          })}
          {trends.map((trend, index) => {
            const barHeight = trend.count === 0 ? 0 : (trend.count / maxCount) * graphHeight;
            const x = paddingX + slotWidth * index + (slotWidth - barWidth) / 2;
            const y = top + graphHeight - barHeight;
            return (
              <g key={trend.date}>
                <title>{`${dateLabel(trend.date)}: ${trend.count} requests`}</title>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  rx={Math.min(6, barWidth / 2)}
                  fill="#E54855"
                  opacity={trend.count === 0 ? 0.18 : 0.9}
                />
              </g>
            );
          })}
        </svg>
      </div>
      <div
        className="grid gap-1 text-center text-[11px] text-slate-500"
        style={{ gridTemplateColumns: `repeat(${trends.length}, minmax(0, 1fr))` }}
        aria-hidden="true"
      >
        {trends.map((trend) => <span key={trend.date}>{dateLabel(trend.date)}</span>)}
      </div>
      <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
        <span className="size-2.5 rounded-sm bg-[#E54855]" aria-hidden="true" />
        Donation requests
      </div>
      {trends.every((trend) => trend.count === 0) && (
        <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">
          No request activity in this period.
        </p>
      )}
    </div>
  );
}

function DonationRequestCard({ request }: { request: DonationRequest }) {
  return (
    <article className="rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="truncate font-semibold text-[#172B43]">{request.recipientName || "Recipient"}</h4>
          <p className="mt-1 text-xs text-slate-500">Request #{request.id.slice(-7)}</p>
        </div>
        <StatusBadge status={request.status} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
        <p className="flex items-start gap-1.5 text-slate-600">
          <Droplet className="mt-0.5 size-4 shrink-0 text-[#E54855]" aria-hidden="true" />
          <span className="font-semibold text-[#C43643]">{request.bloodGroup}</span>
        </p>
        <p className="flex items-start gap-1.5 text-slate-600">
          <MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span>{request.district}, {request.upazila}</span>
        </p>
        <p className="flex items-start gap-1.5 text-slate-600">
          <CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span>{formatDonationDate(request)}</span>
        </p>
        <p className="flex items-start gap-1.5 text-slate-600">
          <Clock3 className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span>{request.donationTime || "Time not set"}</span>
        </p>
      </div>
      <Link
        href={`/donation-requests/${request.id}`}
        className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-[#172B43] transition hover:border-[#E54855]/50 hover:text-[#C43643]"
      >
        <Eye className="size-4" aria-hidden="true" />
        View request
      </Link>
    </article>
  );
}

export function VolunteerDashboard() {
  const { user } = useAuth();
  const [period, setPeriod] = useState<TrendPeriod>("daily");
  const [overview, setOverview] = useState<VolunteerOverview | null>(null);
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [requestsError, setRequestsError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setOverviewError(null);
    setRequestsError(null);
    try {
      const [overviewResult, requestsResult] = await Promise.allSettled([
        api.getProtected<VolunteerOverview>("/dashboard/volunteer-overview", { period }),
        api.getProtected<DonationRequest[]>("/donation-requests", {
          page: 1,
          limit: 5,
          sortBy: "createdAt",
          sortOrder: "desc",
        }),
      ]);
      if (overviewResult.status === "fulfilled" && overviewResult.value.data) {
        setOverview(overviewResult.value.data);
      } else {
        setOverviewError(
          overviewResult.status === "rejected"
            ? getErrorMessage(overviewResult.reason, "Unable to load volunteer statistics.")
            : "The volunteer statistics response was incomplete.",
        );
      }
      if (requestsResult.status === "fulfilled" && requestsResult.value.data) {
        setRequests(requestsResult.value.data);
      } else {
        setRequestsError(
          requestsResult.status === "rejected"
            ? getErrorMessage(requestsResult.reason, "Unable to load recent requests.")
            : "The recent requests response was incomplete.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, reloadKey]);

  const fundingValue = overview?.fundingByCurrency.length
    ? overview.fundingByCurrency.map(({ currency, total }) =>
        new Intl.NumberFormat("en", {
          style: "currency",
          currency,
          maximumFractionDigits: 0,
        }).format(total),
      ).join(" · ")
    : "BDT 0";
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";
  const avatarInitial = user?.name?.trim().charAt(0).toUpperCase() || user?.email.charAt(0).toUpperCase() || "V";
  const dashboardError = [overviewError, requestsError].filter(Boolean).join(" ");

  return (
    <ProtectedRoute allowedRoles={["volunteer"]}>
      <DashboardLayout title="Overview">
        <section className="mb-6 overflow-hidden rounded-2xl bg-[#172B43] p-5 text-white shadow-[0_8px_24px_rgba(23,43,67,0.12)] sm:p-7 lg:p-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-white/65">Your volunteer dashboard</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-[30px]">Welcome back, {firstName}</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/70 sm:text-base">
                Thank you for helping connect donors with people in need.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
                <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
                Blood Donation Application Volunteer
              </span>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] p-3 sm:min-w-60">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/15 text-lg font-bold text-white" aria-hidden="true">
                {avatarInitial}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{user?.name || "Blood Donation Application volunteer"}</p>
                <p className="truncate text-sm text-white/60">{user?.email}</p>
              </div>
            </div>
          </div>
        </section>

        {dashboardError && !overview ? (
          <div className="mb-6 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center" role="alert">
            <CircleAlert className="size-5 shrink-0 text-red-700" aria-hidden="true" />
            <p className="flex-1 text-sm text-red-800">{dashboardError}</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 text-sm font-semibold text-red-800 hover:bg-red-50"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : null}

        {loading && !overview ? (
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading volunteer statistics" aria-busy="true">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </section>
        ) : overview ? (
          <>
            {dashboardError && (
              <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
                <span>Some dashboard data could not be refreshed. {dashboardError}</span>
                <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="shrink-0 font-semibold underline">Retry</button>
              </div>
            )}
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Volunteer statistics">
              <StatCard title="Total Donors" value={overview.totalDonors.toLocaleString()} detail="Registered donor accounts" icon={UsersRound} tone="bg-sky-50 text-sky-700" />
              <StatCard title="Total Funding" value={fundingValue} detail="Verified paid contributions" icon={CircleDollarSign} tone="bg-emerald-50 text-emerald-700" />
              <StatCard title="Donation Requests" value={overview.totalRequests.toLocaleString()} detail="All requests on Blood Donation Application" icon={Droplet} tone="bg-rose-50 text-[#E54855]" />
            </section>

            <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(23,43,67,0.04)] sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#E54855]/[0.09] text-[#E54855]">
                    <ChartNoAxesColumnIncreasing className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-bold text-[#172B43]">Donation request activity</h3>
                    <p className="mt-1 text-sm text-slate-500">Request counts grouped from live database records</p>
                  </div>
                </div>
                <div className="inline-flex self-start rounded-xl bg-slate-100 p-1" role="group" aria-label="Chart time period">
                  {(["daily", "weekly", "monthly"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setPeriod(option)}
                      aria-pressed={period === option}
                      className={`min-h-9 rounded-lg px-3 text-xs font-semibold capitalize transition-colors sm:px-4 ${
                        period === option ? "bg-white text-[#172B43] shadow-sm" : "text-slate-500 hover:text-[#172B43]"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
              {loading && overview.period !== period ? (
                <div className="mt-5 h-56 animate-pulse rounded-xl bg-slate-50" aria-label="Loading chart" />
              ) : (
                <div className="mt-5">
                  <TrendChart trends={overview.trends} period={overview.period} />
                </div>
              )}
            </section>

            <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(23,43,67,0.04)]">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
                <div>
                  <h3 className="font-bold text-[#172B43]">Recent donation requests</h3>
                  <p className="mt-1 text-sm text-slate-500">Latest requests across all statuses</p>
                </div>
                <Link
                  href="/dashboard/all-blood-donation-request"
                  className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-lg px-3 text-sm font-semibold text-[#C43643] transition hover:bg-rose-50"
                >
                  View All Requests
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
              {loading && !requests.length ? (
                <div className="space-y-3 p-5" aria-label="Loading recent requests" aria-busy="true">
                  {Array.from({ length: 3 }, (_, index) => <div key={index} className="h-28 animate-pulse rounded-xl bg-slate-100" />)}
                </div>
              ) : requestsError ? (
                <div className="m-4 rounded-xl border border-red-200 bg-red-50 p-4 sm:m-5" role="alert">
                  <p className="text-sm text-red-800">Could not load recent requests: {requestsError}</p>
                  <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-2 text-sm font-semibold text-red-800 underline">Retry</button>
                </div>
              ) : requests.length ? (
                <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2">
                  {requests.map((request) => <DonationRequestCard key={request.id} request={request} />)}
                </div>
              ) : (
                <div className="px-5 py-12 text-center">
                  <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                    <Droplet className="size-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3 font-semibold text-[#172B43]">No donation requests yet</p>
                  <p className="mt-1 text-sm text-slate-500">New requests will appear here when they are submitted.</p>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500 sm:px-6">
                <span>{requests.length} most recent {requests.length === 1 ? "request" : "requests"}</span>
                {loading && <LoaderCircle className="size-4 animate-spin" aria-label="Refreshing dashboard" />}
              </div>
            </section>
          </>
        ) : null}
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function availableTransitions(status: DonationStatus): DonationStatus[] {
  if (status === "pending") return ["inprogress", "canceled"];
  if (status === "inprogress") return ["done", "canceled"];
  return [];
}

export function VolunteerAllRequests() {
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [status, setStatus] = useState<"all" | DonationStatus>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const skipNextFetchRef = useRef<{
    page: number;
    status: "all" | DonationStatus;
    reloadKey: number;
  } | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    let isCorrectingPage = false;
    try {
      const response = await api.getProtected<DonationRequest[]>("/donation-requests", {
        page,
        limit: 12,
        status: status === "all" ? undefined : status,
        sortBy: "createdAt",
        sortOrder: "desc",
      });
      if (!response.data || !response.meta) {
        throw new Error("The donation request list was incomplete.");
      }
      setTotal(response.meta.total);
      const correction = reconcileRequestPage(
        page,
        response.meta.total,
        response.meta.totalPages,
      );
      setTotalPages(Math.max(1, response.meta.totalPages));
      if (correction.page !== page) {
        setRequests([]);
        if (!correction.needsRefetch) {
          skipNextFetchRef.current = {
            page: correction.page,
            status,
            reloadKey,
          };
        } else {
          isCorrectingPage = true;
        }
        setPage(correction.page);
        return;
      }
      setRequests(response.data);
    } catch (loadError) {
      setError(getErrorMessage(loadError, "Unable to load donation requests."));
    } finally {
      if (!isCorrectingPage) setLoading(false);
    }
  }, [page, reloadKey, status]);

  useEffect(() => {
    const skippedFetch = skipNextFetchRef.current;
    if (
      skippedFetch &&
      skippedFetch.page === page &&
      skippedFetch.status === status &&
      skippedFetch.reloadKey === reloadKey
    ) {
      skipNextFetchRef.current = null;
      return;
    }
    skipNextFetchRef.current = null;
    void loadRequests();
  }, [loadRequests, page, reloadKey, status]);

  const updateStatus = async (request: DonationRequest, nextStatus: DonationStatus) => {
    setSavingId(request.id);
    setError(null);
    try {
      await api.patchProtected(`/donation-requests/${request.id}/status`, { status: nextStatus });
      await loadRequests();
    } catch (updateError) {
      if (updateError instanceof ApiError && updateError.status === 409) {
        setError(
          nextStatus === "done"
            ? "This request is not ready to be marked done. Refresh the list and check its completion requirements before trying again."
            : "This request's status has changed. Refresh the list before trying again.",
        );
      } else {
        setError(getErrorMessage(updateError, "Unable to update this request."));
      }
    } finally {
      setSavingId(null);
    }
  };

  const changeFilter = (value: "all" | DonationStatus) => {
    setStatus(value);
    setPage(1);
  };

  return (
    <ProtectedRoute allowedRoles={["volunteer"]}>
      <DashboardLayout title="All Blood Donation Requests">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#172B43]">All blood donation requests</h2>
            <p className="mt-1 text-sm text-slate-500">Review requests and update their progress.</p>
          </div>
          <label className="w-full text-sm font-medium text-slate-700 sm:w-56">
            Filter by status
            <select
              value={status}
              onChange={(event) => changeFilter(event.target.value as "all" | DonationStatus)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#172B43] outline-none focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10"
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="inprogress">In Progress</option>
              <option value="done">Done</option>
              <option value="canceled">Canceled</option>
            </select>
          </label>
        </div>

        {error && (
          <div className="mb-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center" role="alert">
            <CircleAlert className="size-5 shrink-0 text-red-700" aria-hidden="true" />
            <p className="flex-1 text-sm text-red-800">{error}</p>
            <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="inline-flex min-h-10 items-center gap-2 self-start rounded-lg bg-white px-3 text-sm font-semibold text-red-800 hover:bg-red-100">
              <RefreshCw className="size-4" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(23,43,67,0.04)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
            <h3 className="font-semibold text-[#172B43]">Requests</h3>
            {!loading && !error && <span className="text-sm text-slate-500">{total} found</span>}
          </div>
          {loading && !requests.length ? (
            <div className="space-y-3 p-5" aria-label="Loading donation requests" aria-busy="true">
              {Array.from({ length: 4 }, (_, index) => <div key={index} className="h-28 animate-pulse rounded-xl bg-slate-100" />)}
            </div>
          ) : requests.length ? (
            <div className="divide-y divide-slate-100">
              {requests.map((request) => {
                const transitions = availableTransitions(request.status);
                const actionableTransitions = transitions.filter(
                  (nextStatus) => nextStatus !== "done" || request.canBeMarkedDone,
                );
                return (
                  <article key={request.id} className="grid min-w-0 gap-4 p-4 sm:p-5 md:grid-cols-2 2xl:grid-cols-[minmax(0,1.35fr)_minmax(5rem,.55fr)_minmax(0,1fr)_minmax(0,1.1fr)_auto] 2xl:items-center">
                    <div className="min-w-0 md:col-span-2 2xl:col-span-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="truncate font-semibold text-[#172B43]">{request.recipientName || "Recipient"}</h4>
                        <StatusBadge status={request.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">Request #{request.id.slice(-7)}</p>
                    </div>
                    <p className="flex min-w-0 items-center gap-2 text-sm text-slate-600">
                      <Droplet className="size-4 shrink-0 text-[#E54855]" aria-hidden="true" />
                      <span className="font-semibold text-[#C43643]">{request.bloodGroup}</span>
                    </p>
                    <p className="flex min-w-0 items-center gap-2 text-sm text-slate-600">
                      <MapPin className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="min-w-0 break-words">{request.district}, {request.upazila}</span>
                    </p>
                    <p className="flex min-w-0 items-center gap-2 text-sm text-slate-600">
                      <CalendarDays className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="min-w-0 break-words">{formatDonationDate(request)}{request.donationTime ? ` · ${request.donationTime}` : ""}</span>
                    </p>
                    <div className="flex min-w-0 flex-wrap items-center gap-2 md:col-span-2 2xl:col-span-1">
                      <Link href={`/donation-requests/${request.id}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-[#172B43] hover:border-[#E54855]/50 hover:text-[#C43643]">
                        <Eye className="size-4" aria-hidden="true" />
                        View
                      </Link>
                      {actionableTransitions.map((nextStatus) => (
                        <button
                          key={nextStatus}
                          type="button"
                          disabled={savingId === request.id}
                          onClick={() => void updateStatus(request, nextStatus)}
                          className={`min-h-10 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition disabled:cursor-wait disabled:opacity-50 ${
                            nextStatus === "canceled"
                              ? "border border-red-200 text-red-700 hover:bg-red-50"
                              : "bg-[#172B43] text-white hover:bg-[#223b58]"
                          }`}
                        >
                          {savingId === request.id ? "Saving…" : `Mark ${statusLabel[nextStatus]}`}
                        </button>
                      ))}
                      {request.status === "inprogress" && !request.canBeMarkedDone && (
                        <p className="basis-full text-xs leading-5 text-amber-800" role="status">
                          Not ready to complete: assign a donor and hospital, complete the donor profile, and ensure enough blood inventory is available.
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : !loading && !error ? (
            <div className="px-5 py-12 text-center">
              <Droplet className="mx-auto size-8 text-slate-300" aria-hidden="true" />
              <p className="mt-3 font-semibold text-[#172B43]">No requests found</p>
              <p className="mt-1 text-sm text-slate-500">
                {status === "all" ? "There are no donation requests yet." : `There are no ${statusLabel[status].toLowerCase()} requests.`}
              </p>
            </div>
          ) : null}
          {!loading && !error && totalPages > 1 && (
            <nav className="flex items-center justify-between border-t border-slate-100 px-4 py-3 sm:px-6" aria-label="Donation request pages">
              <button
                type="button"
                onClick={() => setPage((current) => current - 1)}
                disabled={page <= 1}
                className="min-h-10 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-600 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-slate-500">Page {page} of {totalPages}</span>
              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={page >= totalPages}
                className="min-h-10 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-600 disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          )}
        </section>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
