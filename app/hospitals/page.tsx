"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { bangladeshDivisions, bangladeshDistricts, bangladeshUpazilas } from "@/lib/bangladesh-location";

interface Hospital {
  id: string;
  name: string;
  nameBn?: string;
  hospitalType?: string;
  divisionId: string;
  districtId: string;
  upazilaId: string;
  address?: string;
  phone?: string;
  verificationStatus?: string;
  emergencyAvailable?: boolean;
  icuAvailable?: boolean;
  ambulanceAvailable?: boolean;
}

export default function HospitalsPage() {
  const [search, setSearch] = useState("");
  const [divisionId, setDivisionId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [upazilaId, setUpazilaId] = useState("");
  const [hospitalType, setHospitalType] = useState("");
  const [page, setPage] = useState(1);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get<Hospital[]>("/hospitals", {
      search: search || undefined,
      divisionId: divisionId || undefined,
      districtId: districtId || undefined,
      upazilaId: upazilaId || undefined,
      hospitalType: hospitalType || undefined,
      status: "approved",
      page,
      limit: 100,
    }).then((response) => {
      setHospitals(response.data ?? []);
      setTotalPages(response.meta?.totalPages ?? 1);
      setError("");
    }).catch((loadError) => {
      setError(loadError instanceof ApiError ? loadError.message : "Could not load hospitals.");
    });
  }, [search, divisionId, districtId, upazilaId, hospitalType, page]);

  const districts = bangladeshDistricts.filter((item) => item.division_id === divisionId);
  const upazilas = bangladeshUpazilas.filter((item) => item.district_id === districtId);
  const visibleHospitals = showAll ? hospitals : hospitals.slice(0, 6);

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-crimson-700">Verified care</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">Bangladesh Hospital Directory</h1>
        </div>
        <Link href="/hospitals/add" className="rounded-lg bg-crimson-700 px-4 py-2.5 text-sm font-bold text-white">Add Hospital</Link>
      </div>

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-4">
        <input
          type="search"
          value={search}
          onChange={(event) => { setSearch(event.target.value); setPage(1); setShowAll(false); }}
          placeholder="Search a hospital name, location or address"
          className="mb-3 h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-crimson-600 focus:ring-4 focus:ring-crimson-100"
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select value={divisionId} onChange={(event) => { setDivisionId(event.target.value); setDistrictId(""); setUpazilaId(""); setPage(1); }} className="rounded-lg border border-slate-300 px-3 py-2.5">
          <option value="">All divisions</option>
          {bangladeshDivisions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <select value={districtId} onChange={(event) => { setDistrictId(event.target.value); setUpazilaId(""); setPage(1); }} className="rounded-lg border border-slate-300 px-3 py-2.5">
          <option value="">All districts</option>
          {districts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <select value={upazilaId} onChange={(event) => { setUpazilaId(event.target.value); setPage(1); }} className="rounded-lg border border-slate-300 px-3 py-2.5">
          <option value="">All upazilas</option>
          {upazilas.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <select value={hospitalType} onChange={(event) => { setHospitalType(event.target.value); setPage(1); }} className="rounded-lg border border-slate-300 px-3 py-2.5">
          <option value="">All types</option>
          {["Government", "Private", "Specialized", "Medical College"].map((type) => <option key={type}>{type}</option>)}
        </select>
        </div>
      </section>

      {error && <p className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleHospitals.map((hospital) => (
          <Link key={hospital.id} href={`/hospitals/${hospital.id}`} className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-crimson-300 hover:shadow-sm">
            <p className="text-xs font-bold uppercase text-crimson-700">{hospital.hospitalType}</p>
            <h2 className="mt-2 text-lg font-bold text-slate-950">{hospital.name}</h2>
            {hospital.nameBn && <p className="mt-1 text-sm text-slate-600">{hospital.nameBn}</p>}
            <p className="mt-3 text-sm text-slate-600">{hospital.address || "Address not provided"}</p>
          </Link>
        ))}
      </div>
      {hospitals.length === 0 && !error && <p className="mt-10 text-center text-slate-500">No verified hospitals found.</p>}
      {hospitals.length > 6 && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAll((value) => !value)}
            className="rounded-lg bg-crimson-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-crimson-800"
          >
            {showAll ? "Show fewer hospitals" : "View all hospitals"}
          </button>
        </div>
      )}
      <div className="mt-8 flex items-center justify-center gap-3">
        <button disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Previous</button>
        <span className="text-sm text-slate-600">Page {page} of {totalPages}</span>
        <button disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Next</button>
      </div>
    </main>
  );
}
