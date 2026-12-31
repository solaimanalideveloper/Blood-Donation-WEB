"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  CircleDollarSign,
  Droplet,
  LoaderCircle,
  MapPin,
  UsersRound,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { ApiError, api } from "@/lib/api";
import { getFundingHistory, type FundingRecord } from "@/lib/funding";

type Period = "daily" | "weekly" | "monthly";
type RequestStatus = "pending" | "inprogress" | "done" | "canceled";

interface AdminOverviewData {
  totalDonors: number;
  totalRequests: number;
  totalFundingBdt: number;
  period: Period;
  trends: Array<{ date: string; count: number }>;
  recentRequests: Array<{
    id: string;
    recipientName?: string;
    bloodGroup: string;
    district: string;
    upazila: string;
    status: RequestStatus;
    createdAt: string;
    donorName?: string | null;
    donorEmail?: string | null;
  }>;
  recentUsers: Array<{
    id: string;
    name: string | null;
    email: string;
    avatarUrl?: string | null;
    role: string;
    status: string;
    createdAt: string;
  }>;
}

const statusClasses: Record<RequestStatus, string> = {
  pending: "bg-amber-50 text-amber-800",
  inprogress: "bg-sky-50 text-sky-800",
  done: "bg-emerald-50 text-emerald-800",
  canceled: "bg-slate-100 text-slate-600",
};

function RecentAdminFunding() {
  const [records, setRecords] = useState<FundingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const loadFunding = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getFundingHistory({ page: 1, limit: 5 });
      setRecords(result.records);
    } catch (loadError) {
      setError(
        loadError instanceof ApiError || loadError instanceof Error
          ? loadError.message
          : "Unable to load recent funding.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFunding();
  }, [loadFunding, retryKey]);

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(23,43,67,0.035)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#E54855]/[0.09] text-[#C43643]">
            <CircleDollarSign className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-bold text-[#172B43]">Recent donor payments</h3>
            <p className="mt-1 text-xs text-slate-500">Payer, request recipient/contact, and Stripe status</p>
          </div>
        </div>
        <Link
          href="/dashboard/admin/funding"
          className="inline-flex items-center gap-1 text-sm font-semibold text-[#C43643] hover:text-[#9f2733]"
        >
          View all
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      {loading ? (
        <div className="space-y-3 p-5" aria-label="Loading recent payments" aria-busy="true">
          {[0, 1, 2].map((item) => <div key={item} className="h-12 animate-pulse rounded-lg bg-slate-100" />)}
          <LoaderCircle className="sr-only animate-spin" aria-hidden="true" />
        </div>
      ) : error ? (
        <div className="m-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4" role="alert">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-sm text-red-800">{error}</p>
          <button type="button" onClick={() => setRetryKey((key) => key + 1)} className="text-sm font-semibold text-red-800 underline">
            Retry
          </button>
        </div>
      ) : records.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-slate-500">No donor funding records yet.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {records.map((record) => (
            <div key={record.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#172B43]">{record.payer?.name || "Payer"}</p>
                <p className="truncate text-xs text-slate-500">{record.payer?.email || `Account #${record.payerId.slice(-6)}`}</p>
                <p className="mt-1 truncate text-xs text-slate-600">
                  Supports: {record.recipient?.name || "Recipient not specified"}
                  {record.recipient?.email ? ` · ${record.recipient.email}` : ""}
                  {record.recipient?.phone ? ` · ${record.recipient.phone}` : ""}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {record.request
                    ? `${record.request.bloodGroup} · ${record.request.upazila}, ${record.request.district}`
                    : `Request #${record.requestId.slice(-6)}`}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="font-semibold text-[#172B43]">
                  {new Intl.NumberFormat("en", {
                    style: "currency",
                    currency: record.currency,
                  }).format(record.amount)}
                </span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  record.status === "paid"
                    ? "bg-emerald-50 text-emerald-800"
                    : record.status === "failed"
                      ? "bg-red-50 text-red-700"
                      : "bg-amber-50 text-amber-800"
                }`}>
                  {record.payment?.status ?? "Not started"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function dateLabel(value: string, period: Period) {
  const date = new Date(value);
  return new Intl.DateTimeFormat("en", {
    ...(period === "monthly" ? { month: "short" } : { month: "short", day: "numeric" }),
    timeZone: "Asia/Dhaka",
  }).format(date);
}

function RequestActivityChart({ data, period }: { data: AdminOverviewData["trends"]; period: Period }) {
  const max = Math.max(1, ...data.map((item) => item.count));
  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-[560px] items-end gap-3 border-b border-slate-100 px-1 pt-4">
        {data.map((item) => (
          <div key={item.date} className="flex min-w-0 flex-1 flex-col items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500">{item.count || ""}</span>
            <div className="flex h-36 w-full items-end justify-center rounded-t-lg bg-slate-50">
              <div
                className="w-[min(34px,65%)] rounded-t-md bg-gradient-to-t from-[#E54855] to-[#F28A91] transition-all"
                style={{ height: `${Math.max(5, (item.count / max) * 100)}%` }}
                title={`${item.count} requests`}
              />
            </div>
            <span className="pb-3 text-[11px] text-slate-400">{dateLabel(item.date, period)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  note,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  note: string;
  icon: typeof UsersRound;
  accent: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_rgba(23,43,67,0.035)] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-[#172B43]">{value}</p>
          <p className="mt-1.5 text-xs text-slate-500">{note}</p>
        </div>
        <span className={`flex size-11 items-center justify-center rounded-xl ${accent}`}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

export function AdminOverview() {
  const { user } = useAuth();
  const [period, setPeriod] = useState<Period>("weekly");
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getProtected<AdminOverviewData>("/dashboard/admin-overview", { period });
      if (!response.data) throw new Error("The dashboard response was empty.");
      setData(response.data);
    } catch (loadError) {
      setError(loadError instanceof ApiError || loadError instanceof Error
        ? loadError.message
        : "Unable to load admin dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => { void load(); }, [load]);

  const greetingName = user?.name?.trim() || "Admin";
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <DashboardLayout title="Overview">
        <section className="relative mb-6 overflow-hidden rounded-2xl bg-[#172B43] px-5 py-6 text-white shadow-[0_10px_30px_rgba(23,43,67,0.12)] sm:px-7 sm:py-7">
          <div className="pointer-events-none absolute -right-10 -top-24 size-64 rounded-full border-[36px] border-white/[0.04]" />
          <div className="pointer-events-none absolute -bottom-28 right-40 size-56 rounded-full border-[28px] border-[#E54855]/[0.18]" />
          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-xs font-semibold text-white/85">
                <span className="size-1.5 rounded-full bg-emerald-400" /> ADMIN CONSOLE
              </div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-[28px]">Welcome back, {greetingName}</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/65">
                Here’s the latest activity across the Blood Donation Application community.
              </p>
            </div>
            <div className="flex items-center gap-3 self-start rounded-xl border border-white/10 bg-white/[0.07] px-3.5 py-2.5 sm:self-auto">
              <span className="flex size-10 items-center justify-center overflow-hidden rounded-full bg-[#E54855] text-sm font-bold">
                {user?.avatarUrl ? <img src={user.avatarUrl} alt="" className="size-full object-cover" /> : greetingName[0]?.toUpperCase()}
              </span>
              <span>
                <span className="block text-sm font-semibold">{greetingName}</span>
                <span className="mt-0.5 inline-flex rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/70">Administrator</span>
              </span>
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => void load()} className="font-semibold underline">Try again</button>
          </div>
        )}

        {loading && !data ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading dashboard" aria-busy="true">
            {Array.from({ length: 3 }, (_, i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-white" />)}
          </div>
        ) : data ? (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Blood Donation Application statistics">
              <StatCard label="Total donors" value={data.totalDonors.toLocaleString()} note="Registered donor accounts" icon={UsersRound} accent="bg-sky-50 text-sky-700" />
              <StatCard label="Total funding" value={`৳${data.totalFundingBdt.toLocaleString()}`} note="Verified BDT contributions" icon={CircleDollarSign} accent="bg-emerald-50 text-emerald-700" />
              <StatCard label="Donation requests" value={data.totalRequests.toLocaleString()} note="All requests in the community" icon={Droplet} accent="bg-rose-50 text-[#E54855]" />
            </section>

            <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_rgba(23,43,67,0.035)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-[#E54855]/[0.09] text-[#E54855]"><ChartNoAxesColumnIncreasing className="size-5" /></span>
                  <div><h3 className="font-bold text-[#172B43]">Donation request activity</h3><p className="mt-1 text-sm text-slate-500">Live requests grouped by creation date</p></div>
                </div>
                <div className="flex rounded-xl bg-slate-100 p-1" role="group" aria-label="Chart period">
                  {(["daily", "weekly", "monthly"] as const).map((item) => (
                    <button key={item} type="button" onClick={() => setPeriod(item)} aria-pressed={period === item} className={`min-h-9 rounded-lg px-3 text-xs font-semibold capitalize ${period === item ? "bg-white text-[#172B43] shadow-sm" : "text-slate-500 hover:text-[#172B43]"}`}>{item}</button>
                  ))}
                </div>
              </div>
              <div className="mt-4"><RequestActivityChart data={data.trends} period={data.period} /></div>
              <p className="mt-3 flex items-center gap-2 text-xs text-slate-400"><CalendarDays className="size-3.5" /> All figures are aggregated from MongoDB.</p>
            </section>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.45fr_0.85fr]">
              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(23,43,67,0.035)]">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                  <div><h3 className="font-bold text-[#172B43]">Recent donation requests</h3><p className="mt-1 text-xs text-slate-500">Latest requests across all statuses</p></div>
                  <Link href="/dashboard/admin/requests" className="inline-flex items-center gap-1 text-xs font-semibold text-[#C43643] hover:text-[#9f2733]">View all <ArrowRight className="size-3.5" /></Link>
                </div>
                {data.recentRequests.length ? (
                  <div className="divide-y divide-slate-100">
                    {data.recentRequests.map((request) => (
                      <div key={request.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4 sm:px-6">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-sm font-bold text-[#C43643]">{request.bloodGroup}</span>
                          <div className="min-w-0"><p className="truncate text-sm font-semibold text-[#172B43]">{request.recipientName || "Blood recipient"}</p><p className="mt-1 flex items-center gap-1 truncate text-xs text-slate-500"><MapPin className="size-3 shrink-0" />{request.upazila}, {request.district}</p></div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClasses[request.status]}`}>{request.status === "inprogress" ? "In progress" : request.status[0].toUpperCase() + request.status.slice(1)}</span>
                          <span className="hidden text-xs text-slate-400 sm:inline">{dateLabel(request.createdAt, "daily")}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <p className="px-5 py-10 text-center text-sm text-slate-500">No requests have been submitted yet.</p>}
              </section>

              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(23,43,67,0.035)]">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                  <div><h3 className="font-bold text-[#172B43]">Recently registered</h3><p className="mt-1 text-xs text-slate-500">New Blood Donation Application community members</p></div>
                  <Link href="/dashboard/all-users" aria-label="View all users" className="rounded-lg p-2 text-slate-400 hover:bg-slate-50 hover:text-[#172B43]"><ArrowRight className="size-4" /></Link>
                </div>
                {data.recentUsers.length ? (
                  <div className="divide-y divide-slate-100">
                    {data.recentUsers.map((member) => (
                      <div key={member.id} className="flex items-center gap-3 px-5 py-3.5">
                        <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#172B43] text-xs font-bold text-white">
                          {member.avatarUrl ? <img src={member.avatarUrl} alt="" className="size-full object-cover" /> : (member.name?.[0] || member.email[0]).toUpperCase()}
                        </span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-[#172B43]">{member.name || "Blood Donation Application member"}</span><span className="block truncate text-xs text-slate-500">{member.email}</span></span>
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold capitalize text-slate-600">{member.role}</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="px-5 py-10 text-center text-sm text-slate-500">No registered users found.</p>}
                <Link href="/dashboard/all-users" className="flex items-center justify-center gap-2 border-t border-slate-100 px-5 py-3.5 text-sm font-semibold text-[#C43643] hover:bg-rose-50/50">Manage users <ArrowRight className="size-4" /></Link>
              </section>
            </div>
          </>
        ) : null}
        <RecentAdminFunding />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
