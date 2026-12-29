"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { ArrowLeft, CircleAlert, LoaderCircle } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { DonationRequestFormFields } from "@/components/dashboard/donation-request-form-fields";
import {
  getRequestFields,
  type DonationRequest,
  type DonationRequestFields,
} from "@/components/dashboard/donation-request-types";
import { ApiError, api } from "@/lib/api";

function EditDonationRequest({ id }: { id: string }) {
  const router = useRouter();
  const [values, setValues] = useState<DonationRequestFields | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadRequest = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getProtected<DonationRequest>(`/donation-requests/${id}`);
      if (!response.data) {
        throw new Error("The donation request response was incomplete. Please try again.");
      }
      if (response.data.status !== "pending") {
        router.replace("/dashboard/my-donation-requests");
        return;
      }
      setValues(getRequestFields(response.data));
    } catch (loadError) {
      setError(
        loadError instanceof ApiError
          ? loadError.message
          : loadError instanceof Error
            ? loadError.message
            : "Unable to load this donation request.",
      );
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    void loadRequest();
  }, [loadRequest, reloadKey]);

  const saveChanges = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!values) return;
    setSaving(true);
    setError(null);
    try {
      const response = await api.patchProtected<DonationRequest>(`/donation-requests/${id}`, {
        ...values,
        units: Number(values.units),
      });
      if (!response.data) {
        throw new Error("The updated donation request was not returned.");
      }
      toast.success("Donation request updated.");
      router.push("/dashboard/my-donation-requests");
    } catch (saveError) {
      const message =
        saveError instanceof ApiError
          ? saveError.message
          : saveError instanceof Error
            ? saveError.message
            : "Unable to update this donation request.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Edit Donation Request">
        <div className="mb-6">
          <Link
            href="/dashboard/my-donation-requests"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-[#172B43]"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to my requests
          </Link>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-[#172B43]">
            Edit donation request
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Pending requests can be updated before they are assigned.
          </p>
        </div>

        {loading ? (
          <div
            className="max-w-4xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
            aria-label="Loading donation request"
            aria-busy="true"
          >
            <div className="h-6 w-48 animate-pulse rounded bg-slate-100" />
            <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
          </div>
        ) : error ? (
          <section
            className="max-w-4xl rounded-2xl border border-red-200 bg-red-50 p-5"
            role="alert"
          >
            <div className="flex items-start gap-3">
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-red-800">Could not load this request</p>
                <p className="mt-1 text-sm text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className="mt-3 rounded-lg px-3 py-1.5 text-sm font-semibold text-red-800 transition-colors hover:bg-red-100"
                >
                  Retry
                </button>
              </div>
            </div>
          </section>
        ) : values ? (
          <form
            onSubmit={saveChanges}
            className="max-w-4xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(23,43,67,0.04)]"
          >
            <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
              <h3 className="font-bold text-[#172B43]">Request details</h3>
              <p className="mt-1 text-sm text-slate-500">
                Update the details for your pending donation request.
              </p>
            </div>
            <div className="p-5 sm:p-7">
              <DonationRequestFormFields
                values={values}
                onChange={(field, value) =>
                  setValues((current) =>
                    current ? { ...current, [field]: value } : current,
                  )
                }
              />
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
              <Link
                href="/dashboard/my-donation-requests"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#E54855] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ce3947] disabled:cursor-wait disabled:opacity-60"
              >
                {saving && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                {saving ? "Saving changes..." : "Save changes"}
              </button>
            </div>
          </form>
        ) : null}
    </DashboardLayout>
  );
}

export default function EditDonationRequestRoute() {
  const params = useParams<{ id: string }>();
  return (
    <ProtectedRoute allowedRoles={["donor"]}>
      <EditDonationRequest id={params.id} />
    </ProtectedRoute>
  );
}
