"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, CircleAlert, LoaderCircle, Pencil, RefreshCw, UserRound } from "lucide-react";
import { toast } from "react-toastify";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

interface VolunteerProfile {
  id: string;
  email: string;
  name: string | null;
  avatarUrl?: string | null;
  role: string;
  status: string;
}

export function VolunteerProfilePage() {
  const { user, refresh } = useAuth();
  const [profile, setProfile] = useState<VolunteerProfile | null>(null);
  const [name, setName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getProtected<VolunteerProfile>("/users/me");
      if (!response.data) throw new Error("Your profile was not returned by the server.");
      setProfile(response.data);
      setName(response.data.name ?? "");
      setAvatarUrl(response.data.avatarUrl ?? "");
    } catch (loadError) {
      setError(
        loadError instanceof ApiError || loadError instanceof Error
          ? loadError.message
          : "Unable to load your profile.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile, reloadKey]);

  const saveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const nextName = name.trim();
      const nextAvatarUrl = avatarUrl.trim() || null;
      await api.patchProtected("/users/me", { name: nextName, avatarUrl: nextAvatarUrl });
      await refresh();
      setProfile((current) => current
        ? { ...current, name: nextName, avatarUrl: nextAvatarUrl }
        : current);
      setEditing(false);
      toast.success("Your profile was updated.");
    } catch (saveError) {
      const message = saveError instanceof ApiError || saveError instanceof Error
        ? saveError.message
        : "Unable to update your profile.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["volunteer"]}>
      <DashboardLayout title="My Profile" showFooter={false}>
        <section className="max-w-3xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(23,43,67,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
            <div className="flex items-center gap-4">
            <span
              className="flex size-14 items-center justify-center overflow-hidden rounded-full bg-[#172B43] text-white"
              style={profile?.avatarUrl ? { backgroundImage: `url("${profile.avatarUrl}")`, backgroundPosition: "center", backgroundSize: "cover" } : undefined}
            >
              {profile?.avatarUrl ? null : <UserRound className="size-6" aria-hidden="true" />}
            </span>
            <div>
              <h2 className="text-lg font-bold text-[#172B43]">My Profile</h2>
              <p className="mt-1 text-sm text-slate-500">Your Blood Donation Application volunteer account details</p>
            </div>
            </div>
            {profile && !editing && (
              <button
                type="button"
                onClick={() => { setError(null); setEditing(true); }}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-[#172B43] hover:bg-slate-50"
              >
                <Pencil className="size-4" aria-hidden="true" />
                Edit profile
              </button>
            )}
          </div>
          {loading && !profile ? (
            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-7" aria-label="Loading profile" aria-busy="true">
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : error && !profile ? (
            <div className="m-5 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:m-7 sm:flex-row sm:items-center" role="alert">
              <CircleAlert className="size-5 shrink-0 text-red-700" aria-hidden="true" />
              <p className="flex-1 text-sm text-red-800">{error}</p>
              <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="inline-flex min-h-10 items-center gap-2 self-start rounded-lg bg-white px-3 text-sm font-semibold text-red-800">
                <RefreshCw className="size-4" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : profile ? (
            <form onSubmit={saveProfile}>
              <dl className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
                {editing ? (
                  <>
                    <label className="text-sm font-medium text-[#172B43]">Full name
                      <input required maxLength={150} value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10" />
                    </label>
                    <label className="text-sm font-medium text-[#172B43]">Email address
                      <input readOnly value={profile.email || user?.email || ""} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-500" />
                    </label>
                    <label className="text-sm font-medium text-[#172B43] sm:col-span-2">Avatar image URL
                      <input type="url" maxLength={2048} value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} placeholder="https://example.com/avatar.jpg" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10" />
                    </label>
                  </>
                ) : (
                  <>
                    <ProfileField label="Full name" value={profile.name || user?.name || "Not provided"} />
                    <ProfileField label="Email address" value={profile.email || user?.email || ""} />
                  </>
                )}
                <ProfileField label="Account type" value={profile.role} capitalize />
                <ProfileField label="Account status" value={profile.status} capitalize />
              </dl>
              {error && <p className="mx-5 mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-7" role="alert">{error}</p>}
              {editing && (
                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => { setName(profile.name ?? ""); setAvatarUrl(profile.avatarUrl ?? ""); setEditing(false); setError(null); }}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#E54855] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ce3947] disabled:opacity-60">
                    {saving ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Check className="size-4" aria-hidden="true" />}
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              )}
            </form>
          ) : null}
        </section>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function ProfileField({
  label,
  value,
  capitalize = false,
}: {
  label: string;
  value: string;
  capitalize?: boolean;
}) {
  return (
    <div>
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className={`mt-1 font-semibold text-[#172B43] ${capitalize ? "capitalize" : ""}`}>{value}</dd>
    </div>
  );
}
