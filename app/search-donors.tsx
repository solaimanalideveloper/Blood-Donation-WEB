"use client";

import { useMemo, useState, type FormEvent } from "react";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAuth } from "@/hooks/useAuth";
import { api, type ApiMeta } from "@/lib/api";
import { bangladeshDistricts, bangladeshUpazilas } from "@/lib/bangladesh-location";

interface Donor {
  id: string;
  bloodGroup: string | null;
  district: string;
  upazila: string;
  availability: boolean;
  eligibility: boolean;
}

interface DonorFilters {
  bloodGroup: string;
  district: string;
  upazila: string;
}

const EMPTY_FILTERS: DonorFilters = {
  bloodGroup: "",
  district: "",
  upazila: "",
};

export function SearchDonorsPage() {
  const { isAuthenticated } = useAuth();
  const [filters, setFilters] = useState<DonorFilters>(EMPTY_FILTERS);
  const [donors, setDonors] = useState<Donor[]>([]);
  const [meta, setMeta] = useState<ApiMeta | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selectedDistrict = bangladeshDistricts.find(
    (district) => district.name === filters.district,
  );
  const upazilaOptions = useMemo(
    () => selectedDistrict
      ? bangladeshUpazilas.filter((upazila) => upazila.district_id === selectedDistrict.id)
      : [],
    [selectedDistrict],
  );

  const search = async (nextPage = 1) => {
    setIsLoading(true);
    setError(null);
    setHasSearched(true);
    try {
      const response = await api.get<Donor[]>("/donors/search", {
        bloodGroup: filters.bloodGroup || undefined,
        district: filters.district.trim() || undefined,
        upazila: filters.upazila.trim() || undefined,
        availability: "true",
        page: nextPage,
        limit: 12,
        sortBy: "createdAt",
        sortOrder: "desc",
      });
      if (!response.data || !response.meta) {
        throw new Error("The API returned an incomplete donor search result.");
      }
      setDonors(response.data);
      setMeta(response.meta);
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : "Unable to search donors.");
      setDonors([]);
      setMeta(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void search();
  };

  const content = (
    <div className="mx-auto max-w-7xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-crimson-700">Find a match</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Search Blood Donors</h1>
        <p className="mt-2 text-slate-600">
          Search active donor profiles by blood group and location. Contact details are never shown publicly.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-8 grid gap-4 rounded-xl border border-border/70 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          <label className="text-sm font-medium text-slate-700">
            Blood group
            <select
              value={filters.bloodGroup}
              onChange={(event) => setFilters({ ...filters, bloodGroup: event.target.value })}
              className="mt-1 block w-full rounded-md border border-border bg-white px-3 py-2"
            >
              <option value="">Any blood group</option>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((group) => (
                <option key={group} value={group}>{group}</option>
              ))}
            </select>
          </label>
          <SearchableDropdown
            label="District"
            value={filters.district}
            options={bangladeshDistricts}
            placeholder="Any district"
            required={false}
            onSelect={(district) => setFilters((current) => ({
              ...current,
              district,
              upazila: "",
            }))}
          />
          <SearchableDropdown
            label="Upazila"
            value={filters.upazila}
            options={upazilaOptions}
            placeholder={selectedDistrict ? "Any upazila" : "Choose a district first"}
            disabled={!selectedDistrict}
            required={false}
            onSelect={(upazila) => setFilters((current) => ({ ...current, upazila }))}
          />
          <div className="flex items-end pb-2 text-sm font-medium text-emerald-800">
            Searching available donors only
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-md bg-crimson-600 px-4 py-2 font-medium text-white hover:bg-crimson-700 disabled:opacity-60"
            >
              {isLoading ? "Searching..." : "Search"}
            </button>
            <button
              type="button"
              onClick={() => {
                setFilters(EMPTY_FILTERS);
                setDonors([]);
                setMeta(null);
                setHasSearched(false);
                setError(null);
              }}
              className="rounded-md border border-border px-3 py-2 text-slate-700 hover:bg-slate-50"
            >
              Clear
            </button>
          </div>
        </form>

        <section className="mt-8" aria-live="polite">
          {!hasSearched && (
            <p className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-600">
              Choose any filters and select Search to find donors.
            </p>
          )}
          {isLoading && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Searching donors">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="h-36 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          )}
          {!isLoading && error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5" role="alert">
              <p className="text-red-800">{error}</p>
              <button onClick={() => void search(meta?.page ?? 1)} className="mt-3 font-medium underline">
                Try again
              </button>
            </div>
          )}
          {!isLoading && hasSearched && !error && donors.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-600">
              No donors match your search.
            </p>
          )}
          {!isLoading && donors.length > 0 && (
            <>
              <div className="mb-4 text-sm text-slate-600">{meta?.total ?? donors.length} donor(s) found</div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {donors.map((donor) => (
                  <article key={donor.id} className="rounded-xl border border-border/70 bg-white p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="rounded-full bg-crimson-50 px-3 py-1 text-lg font-bold text-crimson-700">
                        {donor.bloodGroup ?? "Blood group not provided"}
                      </span>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${donor.availability ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>
                        {donor.availability ? "Available" : "Unavailable"}
                      </span>
                    </div>
                    <p className="mt-4 font-medium text-slate-800">
                      {donor.district}{donor.upazila ? `, ${donor.upazila}` : ""}
                    </p>
                    <p className="mt-2 text-sm text-slate-600">
                      {donor.eligibility ? "Eligible to donate" : "Eligibility not confirmed"}
                    </p>
                  </article>
                ))}
              </div>
              {meta && meta.totalPages > 1 && (
                <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Donor result pages">
                  <button
                    onClick={() => void search(meta.page - 1)}
                    disabled={meta.page <= 1}
                    className="rounded border border-border px-3 py-2 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-slate-600">Page {meta.page} of {meta.totalPages}</span>
                  <button
                    onClick={() => void search(meta.page + 1)}
                    disabled={meta.page >= meta.totalPages}
                    className="rounded border border-border px-3 py-2 disabled:opacity-50"
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
    </div>
  );

  return isAuthenticated ? (
    <DashboardLayout title="Find Donors">{content}</DashboardLayout>
  ) : (
    <main className="min-h-screen bg-white/90 px-4 py-10 sm:px-6 lg:px-8">
      {content}
    </main>
  );
}
