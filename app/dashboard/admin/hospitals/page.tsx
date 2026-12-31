"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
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
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [pendingAction, setPendingAction] = useState<{
    hospital: Hospital;
    action: "approved" | "rejected" | "delete";
  } | null>(null);
  const [editingHospital, setEditingHospital] = useState<Hospital | null>(null);
  const [hospitalName, setHospitalName] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(async () => {
    try {
      const [pending, duplicateResponse, reportResponse] = await Promise.all([
        api.getProtected<Hospital[]>("/hospitals", { status: "pending", page: 1, limit: 50 }),
        api.getProtected<DuplicateGroup[]>("/hospitals/admin/duplicates"),
        api.getProtected<Report[]>("/hospitals/admin/reports"),
      ]);
      setHospitals(pending.data ?? []);
      setDuplicates(duplicateResponse.data ?? []);
      setReports(reportResponse.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load hospital admin data.");
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const performAction = async () => {
    if (!pendingAction) return;
    setConfirming(true);
    try {
      if (pendingAction.action === "delete") {
        await api.deleteProtected(`/hospitals/${pendingAction.hospital.id}`);
        toast.success("Hospital deleted.");
      } else {
        await api.patchProtected(`/hospitals/${pendingAction.hospital.id}/status`, {
          status: pendingAction.action,
        });
        toast.success(`Hospital ${pendingAction.action}.`);
      }
      setPendingAction(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update this hospital.");
    } finally {
      setConfirming(false);
    }
  };

  const saveName = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingHospital || !hospitalName.trim()) return;
    setSaving(true);
    try {
      await api.patchProtected(`/hospitals/${editingHospital.id}`, { name: hospitalName.trim() });
      toast.success("Hospital updated.");
      setEditingHospital(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update this hospital.");
    } finally {
      setSaving(false);
    }
  };

  const normalizedSearch = search.trim().toLowerCase();
  const filteredHospitals = hospitals.filter((hospital) => {
    if (!normalizedSearch) return true;
    return [hospital.name, hospital.nameBn, hospital.address, hospital.submittedBy]
      .filter(Boolean)
    .some((value) => value?.toLowerCase().includes(normalizedSearch));
  });
  const visibleHospitals = showAll ? filteredHospitals : filteredHospitals.slice(0, 6);

  return (
    <section className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-bold text-slate-950">Hospital Administration</h1>
      <section className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold">Detected Duplicates</h2>
          <p className="mt-3 text-3xl font-bold">{duplicates.length}</p>
          {duplicates.slice(0, 5).map((item, index) => (
            <p key={index} className="mt-2 text-sm text-slate-600">
              {item.count} hospitals · {item._id?.nameNormalized}
            </p>
          ))}
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold">Hospital Reports</h2>
          <p className="mt-3 text-3xl font-bold">{reports.length}</p>
          {reports.slice(0, 5).map((item, index) => (
            <p key={index} className="mt-2 text-sm text-slate-600">
              {item.reason}: {item.message || "No message"}
            </p>
          ))}
        </div>
      </section>
      <section className="mt-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-xl font-bold">Pending Hospitals</h2>
          <label className="w-full sm:max-w-md">
            <span className="sr-only">Search hospitals</span>
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setShowAll(false);
              }}
              placeholder="Search hospital name or address"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none placeholder:text-slate-400 focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10"
            />
          </label>
        </div>
        <div className="mt-4 grid gap-4">
          {visibleHospitals.map((hospital) => (
            <article key={hospital.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div><h3 className="font-bold">{hospital.name}</h3>{hospital.nameBn && <p className="text-sm text-slate-600">{hospital.nameBn}</p>}<p className="mt-1 text-sm text-slate-600">{hospital.address}</p>{hospital.submittedBy && <p className="mt-2 text-xs text-slate-500">Submitted by: {hospital.submittedBy}</p>}</div>
                <div className="flex flex-wrap gap-2"><button onClick={() => setPendingAction({ hospital, action: "approved" })} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-bold text-white">Approve</button><button onClick={() => setPendingAction({ hospital, action: "rejected" })} className="rounded-lg bg-amber-600 px-3 py-2 text-sm font-bold text-white">Reject</button><button onClick={() => { setEditingHospital(hospital); setHospitalName(hospital.name); }} className="rounded-lg border px-3 py-2 text-sm font-bold text-slate-700">Edit Name</button><button onClick={() => setPendingAction({ hospital, action: "delete" })} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700">Delete</button></div>
              </div>
            </article>
          ))}
          {visibleHospitals.length === 0 && <p className="text-slate-500">{normalizedSearch ? "No matching pending hospitals." : "No pending hospitals."}</p>}
        </div>
        {filteredHospitals.length > 6 && (
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll((value) => !value)}
              className="rounded-xl border border-[#E54855] px-5 py-2.5 text-sm font-bold text-[#C43643] transition hover:bg-[#E54855] hover:text-white"
            >
              {showAll ? "Show fewer hospitals" : "View all hospitals"}
            </button>
          </div>
        )}
      </section>
      <ConfirmDialog
        open={pendingAction !== null}
        onOpenChange={(open) => { if (!open && !confirming) setPendingAction(null); }}
        title={
          pendingAction?.action === "approved"
            ? "Approve hospital?"
            : pendingAction?.action === "rejected"
              ? "Reject hospital?"
              : "Delete hospital?"
        }
        description={
          pendingAction?.action === "delete"
            ? `Permanently delete ${pendingAction.hospital.name}?`
            : pendingAction
              ? `${pendingAction.action === "approved" ? "Approve" : "Reject"} ${pendingAction.hospital.name}?`
              : ""
        }
        confirmLabel={
          pendingAction?.action === "approved"
            ? "Approve"
            : pendingAction?.action === "rejected"
              ? "Reject"
              : "Delete"
        }
        destructive={pendingAction?.action !== "approved"}
        pending={confirming}
        onConfirm={() => void performAction()}
      />
      <Dialog
        open={editingHospital !== null}
        onOpenChange={(open) => { if (!open && !saving) setEditingHospital(null); }}
      >
        <DialogContent className="max-w-md">
              <DialogTitle>Edit hospital name</DialogTitle>
              <DialogDescription className="mt-1">Update the name shown in Blood Donation Application.</DialogDescription>
              <form onSubmit={saveName} className="mt-5">
                <label className="text-sm font-medium text-[#172B43]">Hospital name
                  <input autoFocus required maxLength={200} value={hospitalName} onChange={(event) => setHospitalName(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10" />
                </label>
                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <DialogClose render={<Button type="button" variant="outline" disabled={saving} className="h-10 rounded-xl px-4" />}>Cancel</DialogClose>
                  <Button type="submit" disabled={saving || !hospitalName.trim()} className="h-10 rounded-xl bg-[#E54855] px-4 text-white hover:bg-[#ce3947]">{saving ? "Saving..." : "Save changes"}</Button>
                </div>
              </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}

export default function HospitalAdminPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <DashboardLayout title="Hospital Management">
        <HospitalAdmin />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
