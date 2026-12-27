"use client";

import type { DonationRequestFields } from "./donation-request-types";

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
  return (
    <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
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
        District
        <input
          required
          maxLength={100}
          value={values.district}
          onChange={(event) => onChange("district", event.target.value)}
          className={inputClassName}
          placeholder="e.g. Dhaka"
        />
      </label>

      <label className="text-sm font-medium text-[#172B43]">
        Upazila
        <input
          required
          maxLength={100}
          value={values.upazila}
          onChange={(event) => onChange("upazila", event.target.value)}
          className={inputClassName}
          placeholder="e.g. Savar"
        />
      </label>

      <label className="text-sm font-medium text-[#172B43]">
        Hospital
        <input
          required
          maxLength={200}
          value={values.hospitalName}
          onChange={(event) => onChange("hospitalName", event.target.value)}
          className={inputClassName}
          placeholder="Hospital or medical center"
        />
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
