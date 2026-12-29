"use client";

import { useEffect, useMemo, useState } from "react";
import type { DonationRequestFields } from "./donation-request-types";
import { bangladeshDivisions, bangladeshDistricts, bangladeshUpazilas } from "@/lib/bangladesh-location";
import { api } from "@/lib/api";
import { SearchableDropdown, type SearchableOption } from "@/components/ui/searchable-dropdown";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

const inputClassName =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#172B43] outline-none transition placeholder:text-slate-400 focus:border-[#E54855] focus:ring-2 focus:ring-[#E54855]/10 disabled:bg-slate-50";

export function DonationRequestFormFields({
  values,
  onChange,
}: {
  values: DonationRequestFields;
  onChange: (field: keyof DonationRequestFields, value: string | number) => void;
}) {
  const [hospitals, setHospitals] = useState<SearchableOption[]>([]);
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
      api.getProtected<SearchableOption[]>("/hospitals", {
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
