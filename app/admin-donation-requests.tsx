"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { CalendarClock, Check, CircleAlert, Droplet, LoaderCircle, ShieldCheck } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { DonationRequestFormFields } from "@/components/dashboard/donation-request-form-fields";
import {
  EMPTY_REQUEST_FIELDS,
  type DonationRequestFields,
  type DonationStatus,
} from "@/components/dashboard/donation-request-types";
import { SearchableDropdown, type SearchableOption } from "@/components/ui/searchable-dropdown";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { bangladeshDistricts, bangladeshUpazilas } from "@/lib/bangladesh-location";

type AdminDonorProfile = {
  optedIn: boolean;
  bloodGroup: string | null;
  district: string;
  upazila: string;
  eligibility: boolean;
  lastDonationDate: string | null;
};

const emptyDonorProfile: AdminDonorProfile = {
  optedIn: false,
  bloodGroup: null,
  district: "",
  upazila: "",
  eligibility: false,
  lastDonationDate: null,
};

function message(error: unknown) {
  return error instanceof ApiError || error instanceof Error
    ? error.message
    : "The request could not be completed.";
}

export function AdminDonationRequestsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<"request" | "donate">("request");
  const [requestValues, setRequestValues] = useState<DonationRequestFields>({
    ...EMPTY_REQUEST_FIELDS,
    recipientName: "",
  });
  const [requestSaving, setRequestSaving] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [donorProfile, setDonorProfile] = useState<AdminDonorProfile>(emptyDonorProfile);
  const [savedDonorOptIn, setSavedDonorOptIn] = useState(false);
  const [donorProfileLoading, setDonorProfileLoading] = useState(true);
  const [donorProfileSaving, setDonorProfileSaving] = useState(false);
  const [donorProfileError, setDonorProfileError] = useState<string | null>(null);
  const [donorProfileLoadError, setDonorProfileLoadError] = useState<string | null>(null);
  const [donorProfileReload, setDonorProfileReload] = useState(0);
  const [hospitals, setHospitals] = useState<SearchableOption[]>([]);
  const [hospitalsLoading, setHospitalsLoading] = useState(false);
  const [hospitalSearch, setHospitalSearch] = useState("");
  const [hospitalListError, setHospitalListError] = useState<string | null>(null);
  const [hospitalReload, setHospitalReload] = useState(0);
  const [appointmentError, setAppointmentError] = useState<string | null>(null);
  const [selectedHospital, setSelectedHospital] = useState<SearchableOption | null>(null);
  const [slotTime, setSlotTime] = useState("");
  const [slotMin, setSlotMin] = useState("");
  const [appointmentSaving, setAppointmentSaving] = useState(false);

  const selectedDistrict = bangladeshDistricts.find((district) => district.name === donorProfile.district);
  const upazilaOptions = useMemo(
    () => selectedDistrict
      ? bangladeshUpazilas.filter((upazila) => upazila.district_id === selectedDistrict.id)
      : [],
    [selectedDistrict],
  );

  useEffect(() => {
    if (user?.name) {
      setRequestValues((current) => current.recipientName
        ? current
        : { ...current, recipientName: user.name ?? "" });
    }
  }, [user?.name]);

  useEffect(() => {
    let active = true;
    async function loadDonorProfile() {
      setDonorProfileLoading(true);
      setDonorProfileLoadError(null);
      setDonorProfileError(null);
      try {
        const response = await api.getProtected<AdminDonorProfile>("/users/me/donor-profile");
        if (!response.data) throw new Error("The donor profile response was empty.");
        if (active) {
          setDonorProfile(response.data);
          setSavedDonorOptIn(response.data.optedIn);
        }
      } catch (loadError) {
        if (active) setDonorProfileLoadError(message(loadError));
      } finally {
        if (active) setDonorProfileLoading(false);
      }
    }
    void loadDonorProfile();
    return () => { active = false; };
  }, [donorProfileReload]);

  useEffect(() => {
    const now = new Date();
    now.setSeconds(0, 0);
    now.setMinutes(now.getMinutes() + 1);
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    setSlotMin(now.toISOString().slice(0, 16));
  }, []);

  useEffect(() => {
    if (tab !== "donate") return;
    let active = true;
    setHospitalsLoading(true);
    setHospitalListError(null);
    const timer = window.setTimeout(() => {
      api.getProtected<SearchableOption[]>("/hospitals", {
        status: "approved",
        search: hospitalSearch.trim() || undefined,
        page: 1,
        limit: 50,
      }).then((response) => {
        if (active) {
          setHospitals(response.data ?? []);
          setHospitalListError(null);
          setHospitalsLoading(false);
        }
      }).catch((loadError: unknown) => {
        if (active) {
          setHospitalListError(message(loadError));
          setHospitalsLoading(false);
        }
      });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [hospitalReload, hospitalSearch, tab]);

  const updateRequestValue = (field: keyof DonationRequestFields, value: string | number) => {
    setRequestValues((current) => ({ ...current, [field]: value }));
  };

  const submitRequest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRequestSaving(true);
    setRequestError(null);
    try {
      const response = await api.postProtected<{ id: string; status: DonationStatus }>(
        "/donation-requests",
        { ...requestValues, units: Number(requestValues.units) },
      );
      if (!response.data?.id) throw new Error("The new donation request was not returned by the server.");
      toast.success("Your blood request has been submitted.");
      router.replace("/dashboard");
    } catch (submitError) {
      setRequestError(message(submitError));
    } finally {
      setRequestSaving(false);
    }
  };

  const saveDonorProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDonorProfileSaving(true);
    setDonorProfileError(null);
    try {
      const response = await api.patchProtected<AdminDonorProfile>(
        "/users/me/donor-profile",
        donorProfile,
      );
      if (!response.data) throw new Error("The donor profile was not returned by the server.");
      setDonorProfile(response.data);
      setSavedDonorOptIn(response.data.optedIn);
      toast.success(response.data.optedIn
        ? "You are now listed as an available donor."
        : "Your donor listing has been turned off.");
    } catch (saveError) {
      setDonorProfileError(message(saveError));
    } finally {
      setDonorProfileSaving(false);
    }
  };

  const bookAppointment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedHospital) return;
    setAppointmentSaving(true);
    setAppointmentError(null);
    try {
      const date = new Date(slotTime);
      if (Number.isNaN(date.getTime()) || date <= new Date()) {
        throw new Error("Choose a future donation appointment time.");
      }
      await api.postProtected("/appointments", {
        hospitalId: selectedHospital.id,
        slotTime: date.toISOString(),
      });
      setSlotTime("");
      toast.success(`Donation appointment booked at ${selectedHospital.name}.`);
    } catch (bookingError) {
      setAppointmentError(message(bookingError));
    } finally {
      setAppointmentSaving(false);
    }
  };

  const canBookAppointment = savedDonorOptIn && donorProfile.optedIn;
  const inputClass = "mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#172B43] outline-none focus:border-[#E54855] focus:ring-2 focus:ring-[#E54855]/10 disabled:bg-slate-50";

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <DashboardLayout title="Admin Donation Requests">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm text-slate-500">Use Blood Donation Application as an admin and as a community member.</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#172B43]">Admin Donation Requests</h2>
          </div>
          <Link href="/dashboard/admin/requests" className="text-sm font-semibold text-[#C43643] hover:underline">
            Manage all donation requests
          </Link>
        </div>

        <div role="tablist" aria-label="Admin donation actions" className="mb-5 flex flex-wrap gap-2">
          <button type="button" role="tab" aria-selected={tab === "request"} onClick={() => setTab("request")} className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${tab === "request" ? "bg-[#E54855] text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
            <span className="inline-flex items-center gap-2"><Droplet className="size-4" />Request Blood</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === "donate"} onClick={() => setTab("donate")} className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${tab === "donate" ? "bg-[#E54855] text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
            <span className="inline-flex items-center gap-2"><Droplet className="size-4 fill-current" />Donate Blood</span>
          </button>
        </div>

        {tab === "request" ? (
          <section className="max-w-4xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm" role="tabpanel">
            <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
              <h3 className="font-bold text-[#172B43]">Request blood for yourself</h3>
              <p className="mt-1 text-sm text-slate-500">Your admin account stays unchanged; this request is linked to your account.</p>
            </div>
            <form onSubmit={submitRequest}>
              <div className="grid gap-x-6 gap-y-7 p-5 sm:p-7">
                <section>
                  <div className="mb-4 flex items-center gap-2">
                    <ShieldCheck className="size-4 text-slate-400" aria-hidden="true" />
                    <h4 className="text-sm font-semibold text-[#172B43]">Requester information</h4>
                    <span className="text-xs text-slate-400">Read-only</span>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="text-sm font-medium text-[#172B43]">Requester name<input readOnly value={user?.name || ""} className={`${inputClass} bg-slate-50`} /></label>
                    <label className="text-sm font-medium text-[#172B43]">Requester email<input readOnly type="email" value={user?.email || ""} className={`${inputClass} bg-slate-50`} /></label>
                  </div>
                </section>
                <section>
                  <h4 className="mb-1 text-sm font-semibold text-[#172B43]">Blood request details</h4>
                  <p className="mb-4 text-xs text-slate-500">The recipient name is prefilled with your account name; update it if the request is for someone else.</p>
                  <DonationRequestFormFields values={requestValues} onChange={updateRequestValue} />
                </section>
              </div>
              {requestError && <p className="mx-5 mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-7" role="alert">{requestError}</p>}
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-7">
                <button type="submit" disabled={requestSaving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#E54855] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ce3947] disabled:opacity-60">
                  {requestSaving ? <LoaderCircle className="size-4 animate-spin" /> : <Droplet className="size-4" />}
                  {requestSaving ? "Submitting request..." : "Submit blood request"}
                </button>
              </div>
            </form>
          </section>
        ) : (
          <div role="tabpanel" className="grid max-w-5xl gap-5">
            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
                <h3 className="font-bold text-[#172B43]">Donate as an admin</h3>
                <p className="mt-1 text-sm text-slate-500">Your admin role and permissions remain intact. Donor search only shows your blood group, location and availability.</p>
              </div>
              {donorProfileLoading ? (
                <div className="space-y-4 p-5" aria-busy="true"><div className="h-10 animate-pulse rounded-lg bg-slate-100" /><div className="grid gap-4 sm:grid-cols-2"><div className="h-12 animate-pulse rounded-lg bg-slate-100" /><div className="h-12 animate-pulse rounded-lg bg-slate-100" /></div></div>
              ) : donorProfileLoadError ? (
                <div className="p-5 text-sm text-red-800" role="alert">{donorProfileLoadError}<button type="button" onClick={() => setDonorProfileReload((value) => value + 1)} className="ml-3 font-semibold underline">Retry</button></div>
              ) : (
                <form onSubmit={saveDonorProfile}>
                  <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
                    <label className="text-sm font-medium text-[#172B43]">Blood group<select required={donorProfile.optedIn} value={donorProfile.bloodGroup || ""} onChange={(event) => setDonorProfile((current) => ({ ...current, bloodGroup: event.target.value || null }))} className={inputClass}><option value="">Select blood group</option>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((group) => <option key={group}>{group}</option>)}</select></label>
                    <SearchableDropdown label="District" value={donorProfile.district} options={bangladeshDistricts} placeholder="Search district" required={donorProfile.optedIn} onSelect={(district) => setDonorProfile((current) => ({ ...current, district, upazila: "" }))} />
                    <SearchableDropdown label="Upazila" value={donorProfile.upazila} options={upazilaOptions} placeholder={selectedDistrict ? "Search upazila" : "Select district first"} disabled={!selectedDistrict} required={donorProfile.optedIn} onSelect={(upazila) => setDonorProfile((current) => ({ ...current, upazila }))} />
                    <label className="text-sm font-medium text-[#172B43]">Last donation date (optional)<input type="date" value={donorProfile.lastDonationDate || ""} onChange={(event) => setDonorProfile((current) => ({ ...current, lastDonationDate: event.target.value || null }))} className={inputClass} /></label>
                    <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 sm:col-span-2">
                      <input type="checkbox" required={donorProfile.optedIn} checked={donorProfile.eligibility} onChange={(event) => setDonorProfile((current) => ({ ...current, eligibility: event.target.checked }))} className="mt-1 size-4 accent-[#E54855]" />
                      <span><span className="block text-sm font-semibold text-[#172B43]">I confirm I am currently eligible to donate</span><span className="mt-1 block text-xs text-slate-500">This is self-reported information, not a medical assessment.</span></span>
                    </label>
                    <label className={`flex items-start gap-3 rounded-xl border p-4 sm:col-span-2 ${donorProfile.optedIn ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200"}`}>
                      <input type="checkbox" checked={donorProfile.optedIn} onChange={(event) => setDonorProfile((current) => ({ ...current, optedIn: event.target.checked }))} className="mt-1 size-4 accent-[#E54855]" />
                      <span><span className="block text-sm font-semibold text-[#172B43]">List me as an available donor</span><span className="mt-1 block text-xs text-slate-500">Opting out hides this profile from donor search. Name, email and phone are not included in public search results.</span></span>
                    </label>
                  </div>
                  {donorProfileError && <p className="mx-5 mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-7" role="alert">{donorProfileError}</p>}
                  <div className="flex justify-end border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:px-7">
                    <button type="submit" disabled={donorProfileSaving} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#E54855] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ce3947] disabled:opacity-60">{donorProfileSaving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}{donorProfileSaving ? "Saving..." : "Save donor settings"}</button>
                  </div>
                </form>
              )}
            </section>

            <section className="overflow-visible rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
                <h3 className="font-bold text-[#172B43]">Book a donation appointment</h3>
                <p className="mt-1 text-sm text-slate-500">Choose an approved hospital and a future appointment time.</p>
              </div>
              <form onSubmit={bookAppointment} className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
                <div>
                  <SearchableDropdown
                    label="Approved hospital"
                    value={selectedHospital?.name || ""}
                    options={hospitals}
                    placeholder="Search approved hospitals"
                    emptyMessage={hospitalsLoading ? "Searching hospitals..." : "No approved hospitals found."}
                    onSelect={(name) => {
                      setSelectedHospital(hospitals.find((hospital) => hospital.name === name) ?? null);
                      setAppointmentError(null);
                    }}
                    onSearch={setHospitalSearch}
                  />
                </div>
                <label className="text-sm font-medium text-[#172B43]">Appointment time<input required type="datetime-local" min={slotMin || undefined} value={slotTime} onChange={(event) => { setSlotTime(event.target.value); setAppointmentError(null); }} className={inputClass} /></label>
                {hospitalListError && <p className="inline-flex items-start gap-2 text-sm text-red-700 sm:col-span-2" role="alert"><CircleAlert className="mt-0.5 size-4 shrink-0" />{hospitalListError}<button type="button" onClick={() => setHospitalReload((value) => value + 1)} className="font-semibold underline">Retry</button></p>}
                {appointmentError && <p className="inline-flex items-start gap-2 text-sm text-red-700 sm:col-span-2" role="alert"><CircleAlert className="mt-0.5 size-4 shrink-0" />{appointmentError}</p>}
                <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                  {!canBookAppointment && <p className="text-xs text-amber-800">Choose a hospital and time; save an eligible, available donor profile before booking.</p>}
                  <button type="submit" disabled={!canBookAppointment || !selectedHospital || !slotTime || appointmentSaving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#172B43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#223b5b] disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto"><CalendarClock className="size-4" />{appointmentSaving ? "Booking..." : "Book appointment"}</button>
                </div>
              </form>
            </section>
          </div>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
