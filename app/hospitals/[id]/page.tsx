"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { bangladeshDivisions, bangladeshDistricts, bangladeshUpazilas } from "@/lib/bangladesh-location";
import { toast } from "react-toastify";

interface Hospital {
  name: string;
  nameBn?: string;
  hospitalType?: string;
  divisionId: string;
  districtId: string;
  upazilaId: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  latitude?: number;
  longitude?: number;
  emergencyAvailable?: boolean;
  icuAvailable?: boolean;
  ambulanceAvailable?: boolean;
  description?: string;
}

export default function HospitalDetailsPage() {
  const params = useParams<{ id: string }>();
  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [error, setError] = useState("");
  const [reportReason, setReportReason] = useState("incorrect_information");
  const [reportMessage, setReportMessage] = useState("");

  useEffect(() => {
    api.get<Hospital>(`/hospitals/${params.id}`)
      .then((response) => setHospital(response.data ?? null))
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : "Could not load hospital."));
  }, [params.id]);

  if (error) return <main className="mx-auto max-w-4xl px-4 py-12 text-red-700">{error}</main>;
  if (!hospital) return <main className="mx-auto max-w-4xl px-4 py-12 text-slate-500">Loading hospital...</main>;

  const division = bangladeshDivisions.find((item) => item.id === hospital.divisionId)?.name;
  const district = bangladeshDistricts.find((item) => item.id === hospital.districtId)?.name;
  const upazila = bangladeshUpazilas.find((item) => item.id === hospital.upazilaId)?.name;
  const mapUrl = hospital.latitude && hospital.longitude
    ? `https://www.google.com/maps?q=${hospital.latitude},${hospital.longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${hospital.name}, ${hospital.address ?? ""}, ${upazila ?? ""}, ${district ?? ""}, Bangladesh`)}`;

  return (
    <main className="mx-auto min-h-[70vh] max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-sm font-bold uppercase text-crimson-700">{hospital.hospitalType}</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-950">{hospital.name}</h1>
      {hospital.nameBn && <p className="mt-2 text-lg text-slate-600">{hospital.nameBn}</p>}
      <div className="mt-8 grid gap-6 rounded-xl border border-slate-200 bg-white p-6 sm:grid-cols-2">
        <div><p className="text-xs font-bold uppercase text-slate-400">Location</p><p className="mt-2">{[hospital.address, upazila, district, division].filter(Boolean).join(", ")}</p></div>
        {hospital.phone && <div><p className="text-xs font-bold uppercase text-slate-400">Phone</p><p className="mt-2">{hospital.phone}</p></div>}
        {hospital.email && <div><p className="text-xs font-bold uppercase text-slate-400">Email</p><p className="mt-2">{hospital.email}</p></div>}
        {hospital.website && <div><p className="text-xs font-bold uppercase text-slate-400">Website</p><a className="mt-2 block text-crimson-700 underline" href={hospital.website} target="_blank" rel="noreferrer">{hospital.website}</a></div>}
      </div>
      {hospital.description && <p className="mt-6 leading-7 text-slate-700">{hospital.description}</p>}
      <div className="mt-6 flex flex-wrap gap-2">
        {hospital.emergencyAvailable && <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm text-emerald-700">Emergency available</span>}
        {hospital.icuAvailable && <span className="rounded-full bg-sky-50 px-3 py-1 text-sm text-sky-700">ICU available</span>}
        {hospital.ambulanceAvailable && <span className="rounded-full bg-amber-50 px-3 py-1 text-sm text-amber-700">Ambulance available</span>}
      </div>
      <a href={mapUrl} target="_blank" rel="noreferrer" className="mt-8 inline-block rounded-lg bg-slate-900 px-5 py-3 font-bold text-white">Open in Google Maps</a>
      <section className="mt-10 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold">Report incorrect hospital information</h2>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <select value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="rounded-lg border px-3 py-2.5">
            <option value="incorrect_information">Incorrect information</option>
            <option value="closed">Hospital closed</option>
            <option value="duplicate">Duplicate listing</option>
            <option value="unsafe">Unsafe or malicious listing</option>
            <option value="other">Other</option>
          </select>
          <input value={reportMessage} onChange={(event) => setReportMessage(event.target.value)} maxLength={1000} placeholder="Optional details" className="min-w-0 flex-1 rounded-lg border px-3 py-2.5" />
          <button onClick={async () => {
            try {
              await api.postProtected(`/hospitals/${params.id}/reports`, { reason: reportReason, message: reportMessage });
              toast.success("Hospital report submitted.");
              setReportMessage("");
            } catch (reportError) {
              toast.error(reportError instanceof Error ? reportError.message : "Could not submit report.");
            }
          }} className="rounded-lg border border-red-200 px-4 py-2.5 font-bold text-red-700">Submit Report</button>
        </div>
      </section>
    </main>
  );
}
