"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ApiError, api } from "@/lib/api";
import { bangladeshDivisions, bangladeshDistricts, bangladeshUpazilas } from "@/lib/bangladesh-location";

function getSubmissionErrorMessage(error: unknown) {
  if (error instanceof ApiError && Array.isArray(error.details)) {
    const issues = error.details.flatMap((detail) => {
      if (!detail || typeof detail !== "object" || !("message" in detail) || typeof detail.message !== "string") {
        return [];
      }
      const field = "field" in detail && typeof detail.field === "string" ? `${detail.field}: ` : "";
      return [`${field}${detail.message}`];
    });
    if (issues.length > 0) return `${error.message}: ${issues.join("; ")}`;
  }
  return error instanceof Error ? error.message : "Could not submit hospital.";
}

function AddHospitalForm() {
  const router = useRouter();
  const [divisionId, setDivisionId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [upazilaId, setUpazilaId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const districts = bangladeshDistricts.filter((item) => item.division_id === divisionId);
  const upazilas = bangladeshUpazilas.filter((item) => item.district_id === districtId);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    try {
      await api.postProtected("/hospitals", {
        name: form.get("name"),
        nameBn: form.get("nameBn"),
        hospitalType: form.get("hospitalType"),
        divisionId,
        districtId,
        upazilaId,
        address: form.get("address"),
        phone: form.get("phone"),
        email: form.get("email"),
        website: form.get("website"),
        emergencyAvailable: form.get("emergencyAvailable") === "on",
        icuAvailable: form.get("icuAvailable") === "on",
        ambulanceAvailable: form.get("ambulanceAvailable") === "on",
        latitude: form.get("latitude") ? Number(form.get("latitude")) : undefined,
        longitude: form.get("longitude") ? Number(form.get("longitude")) : undefined,
        description: form.get("description"),
      });
      toast.success("Hospital submitted for admin approval.");
      router.push("/hospitals");
    } catch (error) {
      toast.error(getSubmissionErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mt-8 grid gap-5 rounded-xl border border-slate-200 bg-white p-6 sm:grid-cols-2">
      <label className="text-sm font-semibold">Hospital Name (English)<input name="name" required maxLength={200} className="mt-2 w-full rounded-lg border px-3 py-2.5" /></label>
      <label className="text-sm font-semibold">Hospital Name (Bangla)<input name="nameBn" maxLength={200} className="mt-2 w-full rounded-lg border px-3 py-2.5" /></label>
      <label className="text-sm font-semibold">Hospital Type<select name="hospitalType" required className="mt-2 w-full rounded-lg border px-3 py-2.5"><option value="">Select type</option>{["Government","Private","Specialized","Medical College"].map((type) => <option key={type}>{type}</option>)}</select></label>
      <label className="text-sm font-semibold">Division<select required value={divisionId} onChange={(event) => { setDivisionId(event.target.value); setDistrictId(""); setUpazilaId(""); }} className="mt-2 w-full rounded-lg border px-3 py-2.5"><option value="">Select division</option>{bangladeshDivisions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label className="text-sm font-semibold">District<select required value={districtId} onChange={(event) => { setDistrictId(event.target.value); setUpazilaId(""); }} className="mt-2 w-full rounded-lg border px-3 py-2.5"><option value="">Select district</option>{districts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label className="text-sm font-semibold">Upazila<select required value={upazilaId} onChange={(event) => setUpazilaId(event.target.value)} className="mt-2 w-full rounded-lg border px-3 py-2.5"><option value="">Select upazila</option>{upazilas.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label className="text-sm font-semibold sm:col-span-2">Full Address<textarea name="address" required maxLength={500} rows={3} className="mt-2 w-full rounded-lg border px-3 py-2.5" /></label>
      <label className="text-sm font-semibold">Phone<input name="phone" maxLength={30} className="mt-2 w-full rounded-lg border px-3 py-2.5" /></label>
      <label className="text-sm font-semibold">Email<input name="email" type="email" maxLength={200} className="mt-2 w-full rounded-lg border px-3 py-2.5" /></label>
      <label className="text-sm font-semibold">Website<input name="website" type="url" pattern="https?://.+" title="Enter a URL starting with http:// or https://" placeholder="https://" maxLength={300} className="mt-2 w-full rounded-lg border px-3 py-2.5" /></label>
      <div className="flex flex-wrap items-center gap-5 text-sm font-semibold"><label><input name="emergencyAvailable" type="checkbox" className="mr-2" />Emergency</label><label><input name="icuAvailable" type="checkbox" className="mr-2" />ICU</label><label><input name="ambulanceAvailable" type="checkbox" className="mr-2" />Ambulance</label></div>
      <label className="text-sm font-semibold">Latitude<input name="latitude" type="number" step="any" min="-90" max="90" className="mt-2 w-full rounded-lg border px-3 py-2.5" /></label>
      <label className="text-sm font-semibold">Longitude<input name="longitude" type="number" step="any" min="-180" max="180" className="mt-2 w-full rounded-lg border px-3 py-2.5" /></label>
      <label className="text-sm font-semibold sm:col-span-2">Description<textarea name="description" maxLength={3000} rows={4} className="mt-2 w-full rounded-lg border px-3 py-2.5" /></label>
      <button disabled={submitting} className="rounded-lg bg-crimson-700 px-5 py-3 font-bold text-white sm:col-span-2 disabled:opacity-50">{submitting ? "Submitting..." : "Submit Hospital"}</button>
    </form>
  );
}

export default function AddHospitalPage() {
  return <ProtectedRoute><main className="mx-auto max-w-5xl px-4 py-10"><h1 className="text-3xl font-bold">Submit a Hospital</h1><AddHospitalForm /></main></ProtectedRoute>;
}
