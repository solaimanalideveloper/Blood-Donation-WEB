"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { api } from "@/lib/api";

interface Hospital {
  id: string;
  name: string;
  nameBn?: string;
  hospitalType?: string;
  address?: string;
  phone?: string;
  verificationStatus?: string;
  submittedBy?: string;
}

interface Report {
  _id?: string;
  hospitalId?: string;
  reason?: string;
  message?: string;
  status?: string;
  createdAt?: string;
}

interface DuplicateGroup {
  _id?: { upazilaId?: string; nameNormalized?: string };
  count?: number;
  ids?: string[];
}

function HospitalAdmin() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);
  const [reports, setReports] = useState<Report[]>([]);

  const load = useCallback(async () => {
    try {
      const [pending, duplicateResponse, reportResponse] = await Promise.all([
        api.get<Hospital[]>("/hospitals", { status: "pending", page: 1, limit: 50 }),
        api.get<DuplicateGroup[]>("/hospitals/admin/duplicates"),
        api.get<Report[]>("/hospitals/admin/reports"),
      ]);
      setHospitals(pending.data ?? []);
      setDuplicates(duplicateResponse.data ?? []);
      setReports(reportResponse.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load hospital admin data.");
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const setStatus = async (id: string, status: "approved" | "rejected") => {
    await api.patch(`/hospitals/${id}/status`, { status });
    toast.success(`Hospital ${status}.`);
    await load();
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this hospital?")) return;
    await api.delete(`/hospitals/${id}`);
    toast.success("Hospital deleted.");
    await load();
  };

  const editName = async (hospital: Hospital) => {
    const name = window.prompt("Hospital name", hospital.name)?.trim();
    if (!name) return;
    await api.patch(`/hospitals/${hospital.id}`, { name });
    toast.success("Hospital updated.");
    await load();
  };

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-950">Hospital Administration</h1>
      <section className="mt-8">
        <h2 className="text-xl font-bold">Pending Hospitals</h2>
        <div className="mt-4 grid gap-4">
          {hospitals.map((hospital) => (
            <article key={hospital.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div><h3 className="font-bold">{hospital.name}</h3>{hospital.nameBn && <p className="text-sm text-slate-600">{hospital.nameBn}</p>}<p className="mt-1 text-sm text-slate-600">{hospital.address}</p>{hospital.submittedBy && <p className="mt-2 text-xs text-slate-500">Submitted by: {hospital.submittedBy}</p>}</div>
                <div className="flex flex-wrap gap-2"><button onClick={() => void setStatus(hospital.id, "approved")} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-bold text-white">Approve</button><button onClick={() => void setStatus(hospital.id, "rejected")} className="rounded-lg bg-amber-600 px-3 py-2 text-sm font-bold text-white">Reject</button><button onClick={() => void editName(hospital)} className="rounded-lg border px-3 py-2 text-sm font-bold text-slate-700">Edit Name</button><button onClick={() => void remove(hospital.id)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700">Delete</button></div>
              </div>
            </article>
          ))}
          {hospitals.length === 0 && <p className="text-slate-500">No pending hospitals.</p>}
        </div>
      </section>
      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Detected Duplicates</h2><p className="mt-3 text-3xl font-bold">{duplicates.length}</p>{duplicates.slice(0, 5).map((item, index) => <p key={index} className="mt-2 text-sm text-slate-600">{item.count} hospitals · {item._id?.nameNormalized}</p>)}</div>
        <div className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Hospital Reports</h2><p className="mt-3 text-3xl font-bold">{reports.length}</p>{reports.slice(0, 5).map((item, index) => <p key={index} className="mt-2 text-sm text-slate-600">{item.reason}: {item.message || "No message"}</p>)}</div>
      </section>
    </main>
  );
}

export default function HospitalAdminPage() {
  return <ProtectedRoute allowedRoles={["admin"]}><HospitalAdmin /></ProtectedRoute>;
}
