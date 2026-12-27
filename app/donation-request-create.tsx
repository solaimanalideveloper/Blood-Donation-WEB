"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { ArrowLeft, CircleAlert, LoaderCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { DonationRequestFormFields } from "@/components/dashboard/donation-request-form-fields";
import {
  EMPTY_REQUEST_FIELDS,
  type DonationRequestFields,
  type DonationStatus,
} from "@/components/dashboard/donation-request-types";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

const readOnlyFieldClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-600";

export function DonationRequestCreateForm() {
  const { user } = useAuth();
  const router = useRouter();
  const [values, setValues] = useState<DonationRequestFields>(EMPTY_REQUEST_FIELDS);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitRequest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const response = await api.post<{ id: string; status: DonationStatus }>(
        "/donation-requests",
        { ...values, units: Number(values.units) },
      );
      if (!response.data?.id) throw new Error("The new donation request was not returned by the server.");
      toast.success("Your donation request has been created.");
      router.replace("/dashboard/my-donation-requests");
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : submitError instanceof Error
            ? submitError.message
            : "Unable to create your request.",
      );
      setSaving(false);
    }
  };

  const updateValue = (field: keyof DonationRequestFields, value: string | number) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  return (
    <ProtectedRoute allowedRoles={["donor"]}>
      <DashboardLayout title="Create Donation Request">
        <div className="mb-6">
          <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-[#172B43]">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to overview
          </Link>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-[#172B43]">Create donation request</h2>
          <p className="mt-1 text-sm text-slate-500">Share the details so the right donor can respond.</p>
        </div>

        <form onSubmit={submitRequest} className="max-w-4xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(23,43,67,0.04)]">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <h3 className="font-bold text-[#172B43]">Request details</h3>
            <p className="mt-1 text-sm text-slate-500">Fields marked by your browser as required must be completed.</p>
          </div>

          <div className="grid gap-x-6 gap-y-7 p-5 sm:p-7">
            <section aria-labelledby="requester-heading">
              <div className="mb-4 flex items-center gap-2">
                <ShieldCheck className="size-4 text-slate-400" aria-hidden="true" />
                <h4 id="requester-heading" className="text-sm font-semibold text-[#172B43]">Requester information</h4>
                <span className="text-xs text-slate-400">Read-only</span>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="text-sm font-medium text-[#172B43]">
                  Requester name
                  <input readOnly value={user?.name || ""} className={readOnlyFieldClass} placeholder="Name from your account" />
                </label>
                <label className="text-sm font-medium text-[#172B43]">
                  Requester email
                  <input readOnly type="email" value={user?.email || ""} className={readOnlyFieldClass} />
                </label>
              </div>
            </section>

            <section aria-labelledby="recipient-heading">
              <div className="mb-4">
                <h4 id="recipient-heading" className="text-sm font-semibold text-[#172B43]">Recipient and donation details</h4>
                <p className="mt-1 text-xs text-slate-500">This information is shared with authorized users handling the request.</p>
              </div>
              <DonationRequestFormFields values={values} onChange={updateValue} />
            </section>
          </div>

          {error && (
            <div className="mx-5 mb-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 sm:mx-7" role="alert">
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
              <div><p className="text-sm font-semibold text-red-800">Request could not be created</p><p className="mt-0.5 text-sm text-red-700">{error}</p></div>
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <p className="text-xs leading-5 text-slate-500">Your request is created as Pending. The status is managed separately from this form.</p>
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <Link href="/dashboard" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</Link>
              <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#E54855] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ce3947] disabled:cursor-not-allowed disabled:opacity-60">
                {saving && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                {saving ? "Creating request..." : "Create donation request"}
              </button>
            </div>
          </div>
        </form>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
