
"use client";

import {
  DistrictSelect,
  UpazilaSelect,
} from "@/components/shared/location-select";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";

const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

interface DonationRequestFiltersProps {
  bloodGroup?: string;
  district?: string;
  upazila?: string;
}

export default function DonationRequestFilters({
  bloodGroup = "",
  district = "",
  upazila = "",
}: DonationRequestFiltersProps) {
  const router = useRouter();

  const [selectedBloodGroup, setSelectedBloodGroup] =
    useState(bloodGroup);

  const [selectedDistrict, setSelectedDistrict] =
    useState(district);

  const [selectedUpazila, setSelectedUpazila] =
    useState(upazila);

  const hasActiveFilters = Boolean(
    bloodGroup || district || upazila
  );

  const inputClassName =
    "mt-2 h-12 w-full rounded-[5px] border border-[#EADAD7] bg-white px-4 font-sans text-sm text-[#1F2937] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/10";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const params = new URLSearchParams();

    const cleanedDistrict = selectedDistrict.trim();
    const cleanedUpazila = selectedUpazila.trim();

    if (selectedBloodGroup) {
      params.set("bloodGroup", selectedBloodGroup);
    }

    if (cleanedDistrict) {
      params.set("district", cleanedDistrict);
    }

    if (cleanedUpazila) {
      params.set("upazila", cleanedUpazila);
    }

    const queryString = params.toString();

    const url = queryString
      ? `/donation-requests?${queryString}`
      : "/donation-requests";

    router.push(url);
  }

  function handleReset() {
    setSelectedBloodGroup("");
    setSelectedDistrict("");
    setSelectedUpazila("");

    router.push("/donation-requests");
  }

  return (
    <section
      aria-labelledby="donation-filters-title"
      className="mb-10 rounded-[9px] border border-[#EADAD7] bg-white p-5 shadow-[0_8px_30px_rgba(31,41,55,0.03)] sm:p-6"
    >
      <div className="mb-6 flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
          <SlidersHorizontal
            aria-hidden="true"
            className="size-5 text-[#B91C1C]"
          />
        </span>

        <div>
          <h2
            id="donation-filters-title"
            className="font-sans text-base font-extrabold text-[#1F2937]"
          >
            Find Donation Requests
          </h2>

          <p className="mt-1 font-sans text-xs text-[#64748B]">
            Filter by blood group and location.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label
              htmlFor="filter-blood-group"
              className="font-sans text-sm font-semibold text-[#1F2937]"
            >
              Blood Group
            </label>

            <select
              id="filter-blood-group"
              name="bloodGroup"
              value={selectedBloodGroup}
              onChange={(event) =>
                setSelectedBloodGroup(event.target.value)
              }
              className={inputClassName}
            >
              <option value="">All Blood Groups</option>

              {BLOOD_GROUPS.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-district"
              className="font-sans text-sm font-semibold text-[#1F2937]"
            >
              District
            </label>

            <DistrictSelect
              id="filter-district"
              value={selectedDistrict}
              onChange={(value) => { setSelectedDistrict(value); setSelectedUpazila(""); }}
              placeholder="All Districts"
              name="district"
              preserveExistingValue
              className={inputClassName}
            />
          </div>

          <div>
            <label
              htmlFor="filter-upazila"
              className="font-sans text-sm font-semibold text-[#1F2937]"
            >
              Upazila
            </label>

            <UpazilaSelect
              id="filter-upazila"
              value={selectedUpazila}
              onChange={(value) => setSelectedUpazila(value)}
              district={selectedDistrict}
              placeholder="All Upazilas"
              name="upazila"
              preserveExistingValue
              className={inputClassName}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#F0E5E2] pt-5 sm:flex-row sm:items-center">
          <button
            type="submit"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-7 font-sans text-sm font-bold text-white transition-colors hover:bg-[#991B1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C]"
          >
            <Search
              aria-hidden="true"
              className="size-4"
            />
            Search Requests
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-6 font-sans text-sm font-semibold text-[#1F2937] transition-colors hover:bg-[#FFF0EE]"
          >
            <RotateCcw
              aria-hidden="true"
              className="size-4"
            />
            Reset Filters
          </button>

          {hasActiveFilters && (
            <span className="font-sans text-xs font-medium text-[#B91C1C] sm:ml-auto">
              Filters applied
            </span>
          )}
        </div>
      </form>
    </section>
  );
}