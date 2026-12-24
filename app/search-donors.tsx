"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { AnimateOnScroll } from "@/components/ui/animate-on-scroll";
import { SectionTitle } from "@/components/ui/section-title";

const MOCK_DONORS = [
  {
    id: "1",
    bloodGroup: "O+" as const,
    district: "Dhaka",
    upazila: "Savar",
    availability: true,
    eligibility: true,
  },
  {
    id: "2",
    bloodGroup: "A+" as const,
    district: "Chittagong",
    upazila: "Cox's Bazar",
    availability: true,
    eligibility: false,
  },
  {
    id: "3",
    bloodGroup: "B+" as const,
    district: "Dhaka",
    upazila: "Gazipur",
    availability: false,
    eligibility: true,
  },
  {
    id: "4",
    bloodGroup: "AB+" as const,
    district: "Rajshahi",
    upazila: "Pabna",
    availability: true,
    eligibility: true,
  },
  {
    id: "5",
    bloodGroup: "O-" as const,
    district: "Sylhet",
    upazila: "Sreemangal",
    availability: true,
    eligibility: true,
  },
];

interface DonorSearchResult {
  data: Array<{
    id: string;
    bloodGroup: string | null;
    district: string;
    upazila: string;
    availability: boolean;
    eligibility: boolean;
  }>;
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface SearchFilters {
  bloodGroup: string;
  district: string;
  upazila: string;
  availability: string;
  page: number;
}

export function SearchDonorsPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  // Initialize filters from URL search params
  const initBloodGroup = searchParams.get("bloodGroup") || "";
  const initDistrict = searchParams.get("district") || "";
  const initUpazila = searchParams.get("upazila") || "";
  const initAvailability = searchParams.get("availability") || "true";
  const initPage = searchParams.get("page") ? Math.max(1, parseInt(searchParams.get("page") || "1", 10)) : 1;

  const [filters, setFilters] = useState<SearchFilters>({
    bloodGroup: initBloodGroup,
    district: initDistrict,
    upazila: initUpazila,
    availability: initAvailability,
    page: initPage,
  });
  const [results, setResults] = useState<DonorSearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  const apiBase = "/api/v1/donor-search";

  // Track mount
  useEffect(() => {
    setIsMounted(true);
    return () => { setIsMounted(false); };
  }, []);

  // Load results from API
  const loadResults = async () => {
    if (!isMounted) return;
    setLoading(true);
    setError(null);

    try {
      const url = new URL(`${apiBase}/search`);
      url.searchParams.append("bloodGroup", filters.bloodGroup);
      url.searchParams.append("district", filters.district);
      url.searchParams.append("upazila", filters.upazila);
      url.searchParams.append("availability", filters.availability);
      url.searchParams.append("page", String(filters.page));
      url.searchParams.append("limit", "10");

      const response = await fetch(url.toString(), {
        credentials: "include",
        headers: { "Accept": "application/json" },
      });

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(errBody || "Failed to load donors");
      }

      const data: DonorSearchResult = await response.json();
      setResults(data);
      setHasSearched(true);
    } catch (err: any) {
      if (isMounted) {
        setError(err.message || "An unexpected error occurred");
        setResults(null);
      }
    } finally {
      if (isMounted) setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    if (searchParams.size > 0) {
      setFilters({
        bloodGroup: initBloodGroup,
        district: initDistrict,
        upazila: initUpazila,
        availability: initAvailability,
        page: initPage,
      });
      loadResults();
    } else {
      // No URL filters - show mock data
      setResults({
        data: MOCK_DONORS.map((d) => ({
          id: d.id,
          bloodGroup: d.bloodGroup,
          district: d.district,
          upazila: d.upazila,
          availability: d.availability,
          eligibility: d.eligibility,
        })),
        meta: { page: 1, limit: 10, total: MOCK_DONORS.length, totalPages: 1 },
      });
      setHasSearched(true);
    }
  }, [searchParams.size > 0]);

  // Load when core filters change, reset page to 1
  useEffect(() => {
    if (hasSearched) {
      setFilters({ ...filters, page: 1 });
      loadResults();
    }
  }, [hasSearched, filters.bloodGroup, filters.district, filters.upazila, filters.availability]);

  // Mark initial load
  const initLoadRef = useRef(true);
  useEffect(() => {
    initLoadRef.current = false;
  }, []);

  // Handle filter changes - separate handlers for select and checkbox
  const setBloodGroup = (value: string) => setFilters({ ...filters, bloodGroup: value });
  const setDistrict = (value: string) => setFilters({ ...filters, district: value });
  const setUpazila = (value: string) => setFilters({ ...filters, upazila: value });
  const setAvailability = (value: string) => setFilters({ ...filters, availability: value });

  // Handle select change
  const onSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (e.target.name === "bloodGroup") setBloodGroup(value);
    if (e.target.name === "district") setDistrict(value);
    if (e.target.name === "upazila") setUpazila(value);
    if (e.target.name === "availability") setAvailability(value);
  };

  // Handle checkbox click - direct handlers
  const onAvailTrueClick = () => setAvailability("true");
  const onAvailFalseClick = () => setAvailability("false");

  // Clear filters - redirect without search params
  const clearFilters = () => {
    setFilters({
      bloodGroup: "",
      district: "",
      upazila: "",
      availability: "true",
      page: 1,
    });
    setResults(null);
    setHasSearched(false);
    router.replace("/search-donors");
  };

  // Compute available blood groups from results
  const availableBloodGroups = results?.data
    ? [...new Set(results.data.map((d) => d.bloodGroup))].filter(
        (b): b is string => b !== null
      )
    : ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  const availabilityOptions = [
    { value: "true", label: "Available" },
    { value: "false", label: "Not Available" },
  ];

  const commonDistricts = [
    "Dhaka", "Chittagong", "Sylhet", "Rajshahi", "Khulna", "Barisal", "Rangpur", "Mymensingh",
  ];

  const commonUpazilas = ["Savar", "Cox's Bazar", "Gazipur", "Pabna", "Sreemangal"];

  return (
    <section className="py-8 bg-white/90 backdrop-blur-md">
      <AnimateOnScroll>
        <SectionTitle
          title="Search Donors"
          description="Find donors by blood group, location, and availability"
        />
      </AnimateOnScroll>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <section className="py-6 bg-crimson-50 rounded-xl border border-border/50 mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Blood Group</label>
              <select
                name="bloodGroup"
                value={filters.bloodGroup}
                onChange={onSelectChange}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                disabled={loading}
              >
                <option value="">All Blood Groups</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">District</label>
              <select
                name="district"
                value={filters.district}
                onChange={onSelectChange}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                disabled={loading}
              >
                <option value="">All Districts</option>
                {commonDistricts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Upazila</label>
              <select
                name="upazila"
                value={filters.upazila}
                onChange={onSelectChange}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                disabled={loading}
              >
                <option value="">All Upazilas</option>
                {commonUpazilas.map((uz) => (
                  <option key={uz} value={uz}>
                    {uz}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Availability</label>
              <div className="space-y-1">
                <label
                  key="avail-true"
                  className="flex items-center gap-2 cursor-pointer select-none rounded-lg px-3 py-1.5 bg-crimson-50 text-crimson-600 hover:bg-crimson-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500 focus-visible:ring-offset-2"
                  onClick={onAvailTrueClick}
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6L9 17l-5-5"></path>
                  </svg>
                  Available
                </label>
                <label
                  key="avail-false"
                  className="flex items-center gap-2 cursor-pointer select-none rounded-lg px-3 py-1.5 bg-white text-slate-500 hover:bg-crimson-50 hover:text-crimson-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500 focus-visible:ring-offset-2"
                  onClick={onAvailFalseClick}
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="9" cy="21" r="1"></circle>
                    <circle cx="20" cy="21" r="1"></circle>
                  </svg>
                  Not Available
                </label>
              </div>
            </div>
          </div>

          {/* Clear filters button */}
          {filters.bloodGroup || filters.district || filters.upazila || filters.availability !== "true" ? (
            <div className="mt-4 flex justify-end">
              <Link
                href="/search-donors"
                className="text-crimson-600 hover:text-crimson-500 transition-colors text-sm font-medium"
                onClick={(e) => {
                  e.preventDefault();
                  clearFilters();
                }}
              >
                Clear filters
              </Link>
            </div>
          ) : null}
        </section>

        <section className="py-8">
          {/* Loading */}
          {loading && (
            <div className="min-h-64 flex items-center justify-center">
              <p className="text-slate-500">Loading donors...</p>
            </div>
          )}

          {/* Error */}
          {error && results === null && (
            <div className="min-h-64 bg-crimson-50 rounded-xl p-6 border border-border/50">
              <p className="text-crimson-600 text-sm">
                <svg className="w-5 h-5 mr-2 inline-block align-middle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="15" y1="9" x2="9" y2="15"></line>
                  <line x1="9" y1="9" x2="15" y2="15"></line>
                </svg>
                Error loading donors: {error}
              </p>
              <Link
                href="/search-donors"
                className="mt-3 text-crimson-600 hover:text-crimson-500 transition-colors text-sm font-medium"
                >Try again</Link
              >
            </div>
          )}

          {/* No Results */}
          {(!loading || hasSearched) && results && results.data.length === 0 && hasSearched && (
            <div className="min-h-64 text-center py-12">
              <p className="text-slate-500 text-lg">
                No donors found matching your criteria.
                <br />
                <span className="text-crimson-600">Try adjusting your filters</span>.
              </p>
            </div>
          )}

          {/* Results */}
          {results && results.data.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.data.map((donor) => (
                <div
                  key={donor.id}
                  className="bg-white rounded-xl border border-border/50 p-4 hover:border-crimson-200 transition-colors"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-crimson-100 flex items-center justify-center shrink-0">
                      <span className="text-xl font-bold text-crimson-600">
                        {donor.bloodGroup || "N/A"}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-medium text-slate-700">{donor.bloodGroup}</h3>
                      <p className="text-xs text-slate-500">{donor.district}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${donor.availability ? "bg-crimson-100 text-crimson-600" : "bg-slate-100 text-slate-500"}`}
                    >
                      {donor.availability ? "Available" : "Not Available"}
                    </span>
                  </div>
                </div>
              ))}

              {/* Pagination */}
              {results.meta.totalPages > 1 && (
                <div className="mt-6 flex justify-center gap-2">
                  <button
                    className="px-4 py-2 rounded border border-border hover:bg-crimson-50 text-sm disabled:opacity-50"
                    disabled={filters.page <= 1}
                    onClick={() => setFilters({ ...filters, page: filters.page > 1 ? filters.page - 1 : 1 })}
                  >
                    Previous
                  </button>
                  <span className="text-slate-500">
                    Page{" "}{filters.page} of {results.meta.totalPages}
                  </span>
                  <button
                    className="px-4 py-2 rounded border border-border hover:bg-crimson-50 text-sm disabled:opacity-50"
                    disabled={filters.page >= results.meta.totalPages}
                    onClick={() => setFilters({ ...filters, page: filters.page < results.meta.totalPages ? filters.page + 1 : results.meta.totalPages })}
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}