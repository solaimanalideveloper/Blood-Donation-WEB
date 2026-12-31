"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, UserRound } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ApiError, api } from "@/lib/api";

type UserRole = "donor" | "recipient" | "hospital" | "volunteer" | "admin";
type AccountStatus = "active" | "blocked";

interface UserDetails {
  id: string;
  name: string | null;
  email: string;
  avatarUrl: string | null;
  role: UserRole;
  status: AccountStatus;
  createdAt: string;
  profile: Record<string, unknown> | null;
}

const roleTone: Record<UserRole, string> = {
  donor: "bg-blue-50 text-blue-700",
  recipient: "bg-violet-50 text-violet-700",
  hospital: "bg-purple-50 text-purple-700",
  volunteer: "bg-emerald-50 text-emerald-700",
  admin: "bg-rose-50 text-rose-700",
};

function formatValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "Not provided";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" || typeof value === "number") return String(value);
  return null;
}

function formatLabel(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function UserDetailsContent({ userId }: { userId: string }) {
  const [user, setUser] = useState<UserDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUser = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getProtected<UserDetails>(`/users/${userId}`);
      if (!response.data) throw new Error("The API returned no user details.");
      setUser(response.data);
    } catch (loadError) {
      setError(loadError instanceof ApiError || loadError instanceof Error
        ? loadError.message
        : "Unable to load user details.");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  const displayName = user?.name?.trim() || "Blood Donation Application member";
  const profileDetails = Object.entries(user?.profile ?? {})
    .map(([key, value]) => ({ label: formatLabel(key), value: formatValue(value) }))
    .filter((item): item is { label: string; value: string } => item.value !== null);

  return (
    <DashboardLayout title="User Details">
      <div className="mx-auto max-w-4xl">
        <Link href="/dashboard/admin/users" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#C43643]">
          <ArrowLeft className="size-4" />Back to all users
        </Link>
        {loading ? (
          <div className="h-72 animate-pulse rounded-2xl bg-white" />
        ) : error ? (
          <section className="rounded-2xl border border-red-200 bg-red-50 p-6" role="alert">
            <p className="text-sm text-red-800">{error}</p>
            <button type="button" onClick={() => void loadUser()} className="mt-3 text-sm font-semibold text-red-800 underline">Try again</button>
          </section>
        ) : user ? (
          <div className="space-y-5">
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_rgba(23,43,67,0.035)] sm:p-7">
              <div className="flex flex-wrap items-center gap-4">
                <span
                  className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#172B43] text-lg font-bold text-white"
                  style={user.avatarUrl ? { backgroundImage: `url("${user.avatarUrl}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
                  aria-hidden="true"
                >{user.avatarUrl ? "" : displayName[0]?.toUpperCase() || <UserRound className="size-7" />}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-xl font-bold text-[#172B43]">{displayName}</h2>
                  <p className="mt-1 break-all text-sm text-slate-500">{user.email}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${roleTone[user.role]}`}>{user.role}</span>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_rgba(23,43,67,0.035)] sm:p-7">
              <h3 className="font-bold text-[#172B43]">Account details</h3>
              <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Account status</dt><dd className={`mt-1 font-medium capitalize ${user.status === "active" ? "text-emerald-700" : "text-red-700"}`}>{user.status}</dd></div>
                <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Joined</dt><dd className="mt-1 font-medium text-[#172B43]">{new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(new Date(user.createdAt))}</dd></div>
                <div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">User ID</dt><dd className="mt-1 break-all font-mono text-sm text-[#172B43]">{user.id}</dd></div>
              </dl>
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_rgba(23,43,67,0.035)] sm:p-7">
              <h3 className="font-bold text-[#172B43]">Profile details</h3>
              {profileDetails.length ? (
                <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                  {profileDetails.map(({ label, value }) => <div key={label}><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt><dd className="mt-1 break-words font-medium text-[#172B43]">{value}</dd></div>)}
                </dl>
              ) : (
                <p className="mt-3 text-sm text-slate-500">No additional profile information is available.</p>
              )}
            </section>
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
}

export default function AdminUserDetailsPage() {
  const params = useParams<{ id: string }>();
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <UserDetailsContent userId={params.id} />
    </ProtectedRoute>
  );
}
