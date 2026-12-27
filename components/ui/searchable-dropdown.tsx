"use client";

import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";

export type SearchableOption = {
  id: string;
  name: string;
  bn_name?: string;
  verificationStatus?: string;
  source?: string;
};

export function SearchableDropdown({
  label,
  value,
  options,
  placeholder,
  disabled = false,
  required = true,
  emptyMessage = "No matching options",
  allowCustom = false,
  onSelect,
  onSearch,
}: {
  label: string;
  value: string;
  options: SearchableOption[];
  placeholder: string;
  disabled?: boolean;
  required?: boolean;
  emptyMessage?: string;
  allowCustom?: boolean;
  onSelect: (value: string) => void;
  onSearch?: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filteredOptions = options.filter((option) =>
    `${option.name} ${option.bn_name ?? ""}`
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase()),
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
          required={required}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={`${label.toLowerCase().replace(/\s+/g, "-")}-options`}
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
          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-9 py-2.5 text-sm text-[#172B43] outline-none transition placeholder:text-slate-400 focus:border-[#E54855] focus:ring-2 focus:ring-[#E54855]/10 disabled:bg-slate-50"
          placeholder={placeholder}
        />
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
      </span>
      {open && !disabled && (
        <ul
          id={`${label.toLowerCase().replace(/\s+/g, "-")}-options`}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {filteredOptions.slice(0, 100).map((option) => (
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
          {filteredOptions.length === 0 && !(allowCustom && customName) && (
            <li className="px-3 py-2 text-sm text-slate-500">{emptyMessage}</li>
          )}
        </ul>
      )}
    </label>
  );
}
