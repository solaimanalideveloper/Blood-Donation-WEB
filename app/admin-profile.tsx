"use client";

import { useEffect, useState } from "react";
import { Check, LoaderCircle, Pencil, ShieldCheck } from "lucide-react";
import { toast } from "react-toastify";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { AvatarUploadField } from "@/components/profile/avatar-upload-field";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { useAuth } from "@/hooks/useAuth";
import { ApiError, api } from "@/lib/api";
import { bangladeshDistricts, bangladeshUpazilas } from "@/lib/bangladesh-location";

interface AdminProfile {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  profile: {
    bloodGroup?: string | null;
    district?: string;
    upazila?: string;
  } | null;
}

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const inputClass = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-[#172B43] outline-none transition focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10 disabled:bg-slate-50 disabled:text-slate-500";

export function AdminProfilePage() {
  const { refresh } = useAuth();
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [name, setName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  const selectedDistrict = bangladeshDistricts.find((item) => item.name === district);
  const upazilas = selectedDistrict
    ? bangladeshUpazilas.filter((item) => item.district_id === selectedDistrict.id)
    : [];

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await api.getProtected<AdminProfile>("/users/me");
        if (!response.data) throw new Error("The profile response was empty.");
        if (!active) return;
        const result = response.data;
        setProfile(result);
        setName(result.name ?? "");
        setAvatarUrl(result.avatarUrl ?? "");
        setBloodGroup(result.profile?.bloodGroup ?? "");
        setDistrict(result.profile?.district ?? "");
        setUpazila(result.profile?.upazila ?? "");
      } catch (loadError) {
        if (active) setError(loadError instanceof ApiError || loadError instanceof Error ? loadError.message : "Unable to load your profile.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [reload]);

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (avatarUploading) return;
    setSaving(true);
    setError(null);
    try {
      await api.patchProtected("/users/me", {
        name: name.trim(),
        avatarUrl: avatarUrl.trim() || null,
        bloodGroup: bloodGroup || undefined,
        district: district.trim() || undefined,
        upazila: upazila.trim() || undefined,
      });
      await refresh();
      setProfile((current) => current ? {
        ...current,
        name: name.trim(),
        avatarUrl: avatarUrl.trim() || null,
        profile: { bloodGroup: bloodGroup || null, district, upazila },
      } : current);
      setEditing(false);
      toast.success("Admin profile updated.");
    } catch (saveError) {
      const message = saveError instanceof ApiError || saveError instanceof Error ? saveError.message : "Unable to save your profile.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <DashboardLayout title="My Profile" showFooter={false}>
        <div className="mb-6"><p className="text-sm text-slate-500">Update your administrator account information.</p><h2 className="mt-1 text-2xl font-bold tracking-tight text-[#172B43]">My profile</h2></div>
        {loading ? <div className="max-w-4xl animate-pulse rounded-2xl border border-slate-200 bg-white p-8" aria-busy="true"><div className="h-14 w-56 rounded bg-slate-100" /><div className="mt-6 grid gap-4 sm:grid-cols-2">{Array.from({ length: 5 }, (_, i) => <div key={i} className="h-16 rounded bg-slate-100" />)}</div></div>
          : error && !profile ? <div className="max-w-2xl rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800" role="alert">{error}<button type="button" onClick={() => setReload((value) => value + 1)} className="ml-3 font-semibold underline">Try again</button></div>
            : profile && (
              <form onSubmit={save} className="max-w-4xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(23,43,67,0.035)]">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
                  <div className="flex items-center gap-3.5">
                    <span className="flex size-14 items-center justify-center overflow-hidden rounded-full bg-[#172B43] text-lg font-bold text-white" style={profile.avatarUrl ? { backgroundImage: `url("${profile.avatarUrl}")`, backgroundPosition: "center", backgroundSize: "cover" } : undefined}>{profile.avatarUrl ? "" : profile.name?.[0]?.toUpperCase() || profile.email[0].toUpperCase()}</span>
                    <span><span className="block font-bold text-[#172B43]">{profile.name || "Blood Donation Application Admin"}</span><span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-700"><ShieldCheck className="size-3" />Administrator</span></span>
                  </div>
                  {!editing && <button type="button" onClick={() => setEditing(true)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-[#172B43] hover:bg-slate-50"><Pencil className="size-4" />Edit profile</button>}
                </div>
                <div className="grid gap-x-6 gap-y-5 p-5 sm:grid-cols-2 sm:p-7">
                  <label className="text-sm font-medium text-[#172B43]">Full name<input disabled={!editing} required maxLength={150} value={name} onChange={(event) => setName(event.target.value)} className={inputClass} /></label>
                  <label className="text-sm font-medium text-[#172B43]">Email address<input readOnly type="email" value={profile.email} className={`${inputClass} bg-slate-50`} /><span className="mt-1 block text-xs font-normal text-slate-400">Your email is read-only.</span></label>
                  <div className="sm:col-span-2">
                    <AvatarUploadField
                      id="admin-profile-avatar"
                      value={avatarUrl}
                      onChange={setAvatarUrl}
                      onUploadingChange={setAvatarUploading}
                      disabled={!editing}
                    />
                  </div>
                  <label className="text-sm font-medium text-[#172B43]">Blood group<select disabled={!editing} value={bloodGroup} onChange={(event) => setBloodGroup(event.target.value)} className={inputClass}><option value="">Select blood group</option>{bloodGroups.map((group) => <option key={group}>{group}</option>)}</select></label>
                  <SearchableDropdown
                    label="District"
                    value={district}
                    options={bangladeshDistricts}
                    placeholder="Search district"
                    disabled={!editing}
                    required={false}
                    onSelect={(value) => {
                      setDistrict(value);
                      setUpazila("");
                    }}
                  />
                  <SearchableDropdown
                    label="Upazila"
                    value={upazila}
                    options={upazilas}
                    placeholder={selectedDistrict ? "Search upazila" : "Select district first"}
                    disabled={!editing || !selectedDistrict}
                    required={false}
                    onSelect={setUpazila}
                  />
                </div>
                {error && <p className="mx-5 mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-7" role="alert">{error}</p>}
                {editing && <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
                  <button type="button" disabled={saving} onClick={() => { setName(profile.name ?? ""); setAvatarUrl(profile.avatarUrl ?? ""); setBloodGroup(profile.profile?.bloodGroup ?? ""); setDistrict(profile.profile?.district ?? ""); setUpazila(profile.profile?.upazila ?? ""); setEditing(false); setError(null); }} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
                  <button type="submit" disabled={saving || avatarUploading} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#E54855] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ce3947] disabled:opacity-60">{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}{avatarUploading ? "Uploading image..." : saving ? "Saving..." : "Save changes"}</button>
                </div>}
              </form>
            )}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
