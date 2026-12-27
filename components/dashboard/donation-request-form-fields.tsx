"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import type { DonationRequestFields } from "./donation-request-types";
import { bangladeshDivisions, bangladeshDistricts, bangladeshUpazilas } from "@/lib/bangladesh-location";
import { api } from "@/lib/api";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

const inputClassName =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#172B43] outline-none transition placeholder:text-slate-400 focus:border-[#E54855] focus:ring-2 focus:ring-[#E54855]/10 disabled:bg-slate-50";

type SearchOption = {
  id: string;
  name: string;
  bn_name?: string;
  verificationStatus?: string;
  source?: string;
};

function SearchableDropdown({
  label,
  value,
  options,
  placeholder,
  disabled = false,
  emptyMessage = "No matching options",
  allowCustom = false,
  onSelect,
  onSearch,
}: {
  label: string;
  value: string;
  options: SearchOption[];
  placeholder: string;
  disabled?: boolean;
  emptyMessage?: string;
  allowCustom?: boolean;
  onSelect: (value: string) => void;
  onSearch?: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filteredOptions = options.filter((option) =>
    `${option.name} ${option.bn_name ?? ""}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  const customName = query.trim();
  const hasExactMatch = options.some(
    (option) => option.name.toLocaleLowerCase() === customName.toLocaleLowerCase(),
  );

  return (
    <label className="relative block text-sm font-medium text-[#172B43]">
      {label}
      <span className="relative block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input
          required
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={`${label.toLowerCase()}-options`}
          value={open ? query : value}
          disabled={disabled}
          autoComplete="off"
          onFocus={() => {
            setQuery("");
            onSearch?.("");
            setOpen(true);
          }}
          onBlur={() => {
            window.setTimeout(() => {
              setOpen(false);
              setQuery("");
            }, 120);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            onSearch?.(event.target.value);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
          className={`${inputClassName} pr-9 pl-9`}
          placeholder={placeholder}
        />
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
      </span>
      {open && !disabled && (
        <ul
          id={`${label.toLowerCase()}-options`}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {filteredOptions.slice(0, 60).map((option) => (
            <li key={option.id} role="option" aria-selected={value === option.name}>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onSelect(option.name);
                  setOpen(false);
                  setQuery("");
                }}
                className="flex min-h-9 w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-sm hover:bg-rose-50"
              >
                <span>{option.name}</span>
                <span className="flex items-center gap-2">
                  {option.bn_name && <span className="text-xs text-slate-500">{option.bn_name}</span>}
                  {option.verificationStatus === "pending" && option.source === "github_import" && (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">Dataset · unverified</span>
                  )}
                  {option.verificationStatus === "approved" && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">Verified</span>
                  )}
                </span>
              </button>
            </li>
          ))}
          {allowCustom && customName && !hasExactMatch && (
            <li role="option">
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onSelect(customName);
                  setOpen(false);
                  setQuery("");
                }}
                className="min-h-9 w-full px-3 py-1.5 text-left text-sm text-crimson-700 hover:bg-rose-50"
              >
                Use “{customName}” as a custom hospital
              </button>
            </li>
          )}
          {filteredOptions.length === 0 && !customName && (
            <li className="px-3 py-2 text-sm text-slate-500">{emptyMessage}</li>
          )}
        </ul>
      )}
    </label>
  );
}

export function DonationRequestFormFields({
  values,
  onChange,
}: {
  values: DonationRequestFields;
  onChange: (field: keyof DonationRequestFields, value: string | number) => void;
}) {
  const [hospitals, setHospitals] = useState<SearchOption[]>([]);
  const [hospitalSearch, setHospitalSearch] = useState("");
  const [hospitalError, setHospitalError] = useState("");
  const [minimumDate, setMinimumDate] = useState("");

  const division = bangladeshDivisions.find((item) => item.name === values.division);
  const districts = useMemo(
    () => division ? bangladeshDistricts.filter((item) => item.division_id === division.id) : [],
    [division],
  );
  const district = districts.find((item) => item.name === values.district);
  const upazilas = useMemo(
    () => district ? bangladeshUpazilas.filter((item) => item.district_id === district.id) : [],
    [district],
  );
  const upazila = upazilas.find((item) => item.name === values.upazila);

  useEffect(() => {
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, "0");
    setMinimumDate(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`);
  }, []);

  useEffect(() => {
    if (!division || !district || !upazila) {
      setHospitals([]);
      setHospitalError("");
      return;
    }

    const timeout = window.setTimeout(() => {
      api.get<SearchOption[]>("/hospitals", {
        status: "approved",
        includeImported: true,
        divisionId: division.id,
        districtId: district.id,
        upazilaId: upazila.id,
        search: hospitalSearch.trim() || undefined,
        page: 1,
        limit: 50,
      }).then((response) => {
        setHospitals(response.data ?? []);
        setHospitalError("");
      }).catch((error: unknown) => {
        setHospitalError(error instanceof Error ? error.message : "Could not load hospitals.");
      });
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [division, district, upazila, hospitalSearch]);

  return (
    <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
      <label className="text-sm font-medium text-[#172B43]">
        Number
        <input
          required
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={30}
          pattern="[+0-9 ()-]+"
          value={values.contactNumber}
          onChange={(event) => onChange("contactNumber", event.target.value)}
          className={inputClassName}
          placeholder="01XXXXXXXXX"
        />
      </label>

      <label className="text-sm font-medium text-[#172B43]">
        Recipient name
        <input
          required
          maxLength={150}
          autoComplete="name"
          value={values.recipientName}
          onChange={(event) => onChange("recipientName", event.target.value)}
          className={inputClassName}
          placeholder="Name of the person receiving blood"
        />
      </label>

      <label className="text-sm font-medium text-[#172B43]">
        Blood group
        <select
          required
          value={values.bloodGroup}
          onChange={(event) => onChange("bloodGroup", event.target.value)}
          className={inputClassName}
        >
          <option value="">Select blood group</option>
          {bloodGroups.map((bloodGroup) => (
            <option key={bloodGroup} value={bloodGroup}>
              {bloodGroup}
            </option>
          ))}
        </select>
      </label>

      <SearchableDropdown
        label="Division"
        value={values.division}
        options={bangladeshDivisions}
        placeholder="Search division"
        onSelect={(value) => {
          onChange("division", value);
          onChange("district", "");
          onChange("upazila", "");
          onChange("hospitalName", "");
        }}
      />

      <SearchableDropdown
        label="District"
        value={values.district}
        options={districts}
        disabled={!division}
        placeholder={division ? "Search district" : "Select division first"}
        onSelect={(value) => {
          onChange("district", value);
          onChange("upazila", "");
          onChange("hospitalName", "");
        }}
      />

      <SearchableDropdown
        label="Upazila"
        value={values.upazila}
        options={upazilas}
        disabled={!district}
        placeholder={district ? "Search upazila" : "Select district first"}
        onSelect={(value) => {
          onChange("upazila", value);
          onChange("hospitalName", "");
          setHospitalSearch("");
        }}
      />

      <div>
        <SearchableDropdown
          label="Hospital"
          value={values.hospitalName}
          options={hospitals}
          disabled={!upazila}
          placeholder={upazila ? "Search hospital" : "Select upazila first"}
          emptyMessage="No hospital in this location. Search or enter a custom hospital name."
          allowCustom
          onSelect={(value) => onChange("hospitalName", value)}
          onSearch={setHospitalSearch}
        />
        {hospitalError && <p className="mt-1 text-xs text-red-700" role="alert">{hospitalError}</p>}
      </div>

      <label className="text-sm font-medium text-[#172B43]">
        Units needed
        <input
          required
          type="number"
          min={1}
          step={1}
          value={values.units}
          onChange={(event) => onChange("units", Number(event.target.value))}
          className={inputClassName}
        />
      </label>

      <label className="text-sm font-medium text-[#172B43] sm:col-span-2">
        Full address
        <input
          required
          maxLength={500}
          autoComplete="street-address"
          value={values.address}
          onChange={(event) => onChange("address", event.target.value)}
          className={inputClassName}
          placeholder="Street address, area, district"
        />
      </label>

      <label className="text-sm font-medium text-[#172B43]">
        Donation date
        <input
          required
          type="date"
          lang="en-GB"
          min={minimumDate || undefined}
          value={values.donationDate}
          onChange={(event) => onChange("donationDate", event.target.value)}
          className={inputClassName}
        />
      </label>

      <label className="text-sm font-medium text-[#172B43]">
        Donation time
        <input
          required
          type="time"
          value={values.donationTime}
          onChange={(event) => onChange("donationTime", event.target.value)}
          className={inputClassName}
        />
      </label>

      <label className="text-sm font-medium text-[#172B43] sm:col-span-2">
        Request message
        <textarea
          required
          maxLength={1000}
          rows={4}
          value={values.requestMessage}
          onChange={(event) => onChange("requestMessage", event.target.value)}
          className={`${inputClassName} resize-y`}
          placeholder="Share any important details for potential donors"
        />
      </label>
    </div>
  );
}
