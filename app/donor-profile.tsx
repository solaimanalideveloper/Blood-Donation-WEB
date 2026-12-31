"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { Check, CircleAlert, LoaderCircle, Pencil, UserRound } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

interface DonorProfile {
  bloodGroup?: string | null;
  district?: string;
  upazila?: string;
  availability?: boolean;
  eligibility?: boolean;
  lastDonationDate?: string | null;
}

interface ProfileResponse {
  id: string;
  email: string;
  name: string | null;
  role: string;
  status: string;
  profile: DonorProfile | null;
}

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const inputClassName =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-[#172B43] outline-none transition focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10 read-only:bg-slate-50";

export function DonorProfilePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [values, setValues] = useState<DonorProfile>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      setLoading(true);
      setError(null);
      try {
        const response = await api.getProtected<ProfileResponse>("/users/me");
        if (!response.data) throw new Error("Your profile was not returned by the server.");
        if (active) {
          setProfile(response.data);
          const donorProfile = response.data.profile ?? {};
          setValues({
            ...donorProfile,
            lastDonationDate: donorProfile.lastDonationDate?.slice(0, 10) ?? null,
          });
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof ApiError
              ? loadError.message
              : loadError instanceof Error
                ? loadError.message
                : "Unable to load your profile.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProfile();
    return () => { active = false; };
  }, [reloadKey]);

  const saveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updates = {
        bloodGroup: values.bloodGroup || undefined,
        district: values.district?.trim() || undefined,
        upazila: values.upazila?.trim() || undefined,
        availability: values.availability ?? false,
        eligibility: values.eligibility ?? false,
        lastDonationDate: values.lastDonationDate?.slice(0, 10) || null,
      };
      await api.patchProtected("/users/me", updates);
      setProfile((current) => current ? {
        ...current,
        profile: { ...values, lastDonationDate: updates.lastDonationDate },
      } : current);
      setEditing(false);
      toast.success("Your profile was updated.");
      router.replace("/dashboard");
    } catch (saveError) {
      setError(
        saveError instanceof ApiError
          ? saveError.message
          : saveError instanceof Error
            ? saveError.message
            : "Unable to save your profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  const updateValue = <K extends keyof DonorProfile>(field: K, value: DonorProfile[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  return (
    <ProtectedRoute allowedRoles={["donor"]}>
      <DashboardLayout title="My Profile" showFooter={false}>
        <div className="mb-6">
          <p className="text-sm font-medium text-slate-500">Manage your donor information and availability.</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#172B43]">My profile</h2>
        </div>

        {loading ? (
          <div className="max-w-4xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-busy="true" aria-label="Loading profile">
            <div className="h-14 w-14 animate-pulse rounded-full bg-slate-100" />
            <div className="grid gap-5 sm:grid-cols-2">
              {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}
            </div>
          </div>
        ) : error && !profile ? (
          <div className="max-w-2xl rounded-2xl border border-red-200 bg-red-50 p-5" role="alert">
            <div className="flex items-start gap-3">
              <CircleAlert className="mt-0.5 size-5 text-red-600" aria-hidden="true" />
              <div>
                <p className="font-semibold text-red-800">Could not load your profile</p>
                <p className="mt-1 text-sm text-red-700">{error}</p>
                <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-3 text-sm font-semibold text-red-800 underline">Try again</button>
              </div>
            </div>
          </div>
        ) : profile ? (
          <form onSubmit={saveProfile} className="max-w-4xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(23,43,67,0.04)]">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-7">
              <div className="flex items-center gap-3.5">
                <span className="flex size-14 items-center justify-center rounded-full bg-[#172B43] text-lg font-bold text-white" aria-hidden="true">
                  {profile.name?.trim().charAt(0).toUpperCase() || user?.email.charAt(0).toUpperCase() || "D"}
                </span>
                <div>
                  <h3 className="font-bold text-[#172B43]">{profile.name || "Blood Donation Application donor"}</h3>
                  <p className="mt-0.5 text-sm text-slate-500">Donor profile</p>
                </div>
              </div>
              {!editing ? (
                <button
                  type="button"
                  onClick={() => { setError(null); setEditing(true); }}
                  className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-[#172B43] transition-colors hover:border-slate-300 hover:bg-slate-50 sm:self-auto"
                >
                  <Pencil className="size-4" aria-hidden="true" />
                  Edit profile
                </button>
              ) : (
                <span className="inline-flex items-center gap-2 self-start rounded-full bg-[#E54855]/[0.08] px-3 py-1.5 text-xs font-semibold text-[#C43643] sm:self-auto">
                  <UserRound className="size-3.5" aria-hidden="true" />
                  Editing profile
                </span>
              )}
            </div>

            <div className="grid gap-x-6 gap-y-5 p-5 sm:grid-cols-2 sm:p-7">
              <label className="text-sm font-medium text-[#172B43]">
                Full name
                <input readOnly value={profile.name || ""} className={inputClassName} placeholder="Name from your account" />
                <span className="mt-1 block text-xs font-normal text-slate-400">Update your name through account support.</span>
              </label>
              <label className="text-sm font-medium text-[#172B43]">
                Email address
                <input readOnly type="email" value={profile.email || user?.email || ""} className={inputClassName} />
                <span className="mt-1 block text-xs font-normal text-slate-400">Your email is linked to your account and cannot be changed here.</span>
              </label>
              <label className="text-sm font-medium text-[#172B43]">
                Blood group
                <select
                  disabled={!editing}
                  value={values.bloodGroup || ""}
                  onChange={(event) => updateValue("bloodGroup", event.target.value || null)}
                  className={inputClassName}
                >
                  <option value="">Select blood group</option>
                  {bloodGroups.map((bloodGroup) => <option key={bloodGroup} value={bloodGroup}>{bloodGroup}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-[#172B43]">
                District
                <input disabled={!editing} maxLength={100} value={values.district || ""} onChange={(event) => updateValue("district", event.target.value)} className={inputClassName} placeholder="Your district" />
              </label>
              <label className="text-sm font-medium text-[#172B43]">
                Upazila
                <input disabled={!editing} maxLength={100} value={values.upazila || ""} onChange={(event) => updateValue("upazila", event.target.value)} className={inputClassName} placeholder="Your upazila" />
              </label>
              <label className="text-sm font-medium text-[#172B43]">
                Last donation date
                <input disabled={!editing} type="date" value={values.lastDonationDate?.slice(0, 10) || ""} onChange={(event) => updateValue("lastDonationDate", event.target.value || null)} className={inputClassName} />
              </label>
              <fieldset className="sm:col-span-2">
                <legend className="text-sm font-semibold text-[#172B43]">Donation readiness</legend>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${values.availability ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200 bg-white"}`}>
                    <input type="checkbox" disabled={!editing} checked={values.availability ?? false} onChange={(event) => updateValue("availability", event.target.checked)} className="mt-0.5 size-4 rounded border-slate-300 accent-[#E54855] disabled:opacity-70" />
                    <span><span className="block text-sm font-medium text-[#172B43]">Available to donate</span><span className="mt-0.5 block text-xs text-slate-500">Let people know you can currently be contacted.</span></span>
                  </label>
                  <label className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${values.eligibility ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200 bg-white"}`}>
                    <input type="checkbox" disabled={!editing} checked={values.eligibility ?? false} onChange={(event) => updateValue("eligibility", event.target.checked)} className="mt-0.5 size-4 rounded border-slate-300 accent-[#E54855] disabled:opacity-70" />
                    <span><span className="block text-sm font-medium text-[#172B43]">Eligible to donate</span><span className="mt-0.5 block text-xs text-slate-500">Confirm your current self-reported eligibility.</span></span>
                  </label>
                </div>
              </fieldset>
            </div>

            {error && <p className="mx-5 mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-7" role="alert">{error}</p>}

            {editing && (
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => { setValues(profile.profile ?? {}); setEditing(false); setError(null); }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E54855] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ce3947] disabled:opacity-60"
                >
                  {saving ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Check className="size-4" aria-hidden="true" />}
                  {saving ? "Saving profile..." : "Save changes"}
                </button>
              </div>
            )}
          </form>
        ) : null}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
