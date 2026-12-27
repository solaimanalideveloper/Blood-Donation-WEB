"use client";

import { useEffect, useMemo, useState } from "react";
import type { DonationRequestFields } from "./donation-request-types";
import { bangladeshDivisions, bangladeshDistricts, bangladeshUpazilas } from "@/lib/bangladesh-location";
import { api } from "@/lib/api";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

const inputClassName =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-[#172B43] outline-none transition placeholder:text-slate-400 focus:border-[#E54855] focus:ring-4 focus:ring-[#E54855]/10 disabled:bg-slate-50";

export function DonationRequestFormFields({
  values,
  onChange,
}: {
  values: DonationRequestFields;
  onChange: (field: keyof DonationRequestFields, value: string | number) => void;
}) {
  const [hospitals, setHospitals] = useState<Array<{ id: string; name: string }>>([]);

  const division = bangladeshDivisions.find((item) => item.name === values.division);
  const districts = useMemo(
    () => bangladeshDistricts.filter((item) => !division || item.division_id === division.id),
    [division],
  );
  const district = districts.find((item) => item.name === values.district);
  const upazilas = useMemo(
    () => bangladeshUpazilas.filter((item) => !district || item.district_id === district.id),
    [district],
  );

  useEffect(() => {
    api.get<Array<{ id: string; name: string }>>("/hospitals", {
      status: "approved",
      divisionId: division?.id,
      districtId: district?.id,
      upazilaId: upazilas.find((item) => item.name === values.upazila)?.id,
      page: 1,
      limit: 50,
    }).then((response) => setHospitals(response.data ?? []))
      .catch(() => setHospitals([]));
  }, [division?.id, district?.id, values.upazila, upazilas]);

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

      <label className="text-sm font-medium text-[#172B43]">
        Division
        <input
          required
          maxLength={100}
          list="division-options"
          value={values.division}
          onChange={(event) => {
            onChange("division", event.target.value);
            onChange("district", "");
            onChange("upazila", "");
            onChange("hospitalName", "");
          }}
          className={inputClassName}
          placeholder="Search or select division"
        />
        <datalist id="division-options">
          {bangladeshDivisions.map((item) => (
            <option key={item.id} value={item.name}>{item.bn_name}</option>
          ))}
        </datalist>
      </label>

      <label className="text-sm font-medium text-[#172B43]">
        District
        <input
          required
          maxLength={100}
          list="district-options"
          value={values.district}
          onChange={(event) => {
            onChange("district", event.target.value);
            onChange("upazila", "");
            onChange("hospitalName", "");
          }}
          className={inputClassName}
          placeholder="Search or select district"
        />
        <datalist id="district-options">
          {districts.map((item) => (
            <option key={item.id} value={item.name}>{item.bn_name}</option>
          ))}
        </datalist>
      </label>

      <label className="text-sm font-medium text-[#172B43]">
        Upazila
        <input
          required
          maxLength={100}
          list="upazila-options"
          value={values.upazila}
          onChange={(event) => {
            onChange("upazila", event.target.value);
            onChange("hospitalName", "");
          }}
          className={inputClassName}
          placeholder="Search or select upazila"
        />
        <datalist id="upazila-options">
          {upazilas.map((item) => (
            <option key={item.id} value={item.name}>{item.bn_name}</option>
          ))}
        </datalist>
      </label>

      <label className="text-sm font-medium text-[#172B43]">
        Hospital
        <input
          required
          maxLength={200}
          list="hospital-options"
          value={values.hospitalName}
          onChange={(event) => onChange("hospitalName", event.target.value)}
          className={inputClassName}
          placeholder="Search or select hospital"
        />
        <datalist id="hospital-options">
          {hospitals.map((item) => (
            <option key={item.id} value={item.name} />
          ))}
        </datalist>
      </label>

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
          min={new Date().toISOString().slice(0, 10)}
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
