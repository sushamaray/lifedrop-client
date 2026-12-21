
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";

import DonationRequestFilters from "@/components/donation-requests/donation-request-filters";

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock3,
  Droplets,
  Hospital,
  MapPin,
} from "lucide-react";

interface DonationRequest {
  _id: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  status: string;
}

interface DonationRequestsResponse {
  success: boolean;
  data: DonationRequest[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface SearchParams {
  page?: string | string[];
  bloodGroup?: string | string[];
  district?: string | string[];
  upazila?: string | string[];
}

interface PageProps {
  searchParams: Promise<SearchParams>;
}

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

function getSingleValue(
  value: string | string[] | undefined
): string {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return "";
}

function formatDate(value: string): string {
  const [year, month, day] = value
    .split("-")
    .map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day)
  );

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function getPageNumber(value: string): number {
  if (!/^[1-9]\d*$/.test(value)) {
    return 1;
  }

  const parsed = Number(value);

  if (
    !Number.isSafeInteger(parsed) ||
    parsed > 1_000_000
  ) {
    return 1;
  }

  return parsed;
}

function buildQueryString(
  filters: {
    bloodGroup: string;
    district: string;
    upazila: string;
  },
  page: number
): string {
  const params = new URLSearchParams();

  if (filters.bloodGroup) {
    params.set("bloodGroup", filters.bloodGroup);
  }

  if (filters.district) {
    params.set("district", filters.district);
  }

  if (filters.upazila) {
    params.set("upazila", filters.upazila);
  }

  params.set("page", String(page));

  return params.toString();
}

function DonationRequestCard({
  request,
}: {
  request: DonationRequest;
}) {
  return (
    <article className="flex flex-col rounded-[8px] border border-[#EADAD7] bg-white p-6 shadow-[0_8px_30px_rgba(31,41,55,0.03)] transition-all duration-300 hover:-translate-y-1 hover:border-[#E8B8B3] hover:shadow-[0_16px_40px_rgba(185,28,28,0.07)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex size-15 items-center justify-center rounded-[7px] border border-[#F3DEDA] bg-[#FFF0EE]">
          <span className="font-sans text-xl font-extrabold text-[#B91C1C]">
            {request.bloodGroup}
          </span>
        </div>

        <span className="rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-3 py-1.5 font-sans text-xs font-semibold text-[#B91C1C]">
          Pending
        </span>
      </div>

      <h2 className="mt-6 font-sans text-lg font-bold text-[#1F2937]">
        {request.recipientName}
      </h2>

      <div className="mt-5 flex flex-1 flex-col gap-3">
        <p className="flex items-start gap-2 font-sans text-sm leading-6 text-[#64748B]">
          <Hospital className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />
          <span>{request.hospitalName}</span>
        </p>

        <p className="flex items-start gap-2 font-sans text-sm leading-6 text-[#64748B]">
          <MapPin className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />
          <span>
            {request.recipientUpazila},{" "}
            {request.recipientDistrict}
          </span>
        </p>

        <p className="flex items-start gap-2 font-sans text-sm leading-6 text-[#64748B]">
          <CalendarDays className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />
          <span>
            {formatDate(request.donationDate)}
          </span>
        </p>

        <p className="flex items-start gap-2 font-sans text-sm leading-6 text-[#64748B]">
          <Clock3 className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />
          <span>{request.donationTime}</span>
        </p>
      </div>

      <Link
        href={`/donation-requests/${request._id}`}
        className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-5 font-sans text-sm font-bold text-white transition-colors hover:bg-[#991B1B]"
      >
        View Details
        <ArrowRight className="size-4" />
      </Link>
    </article>
  );
}

function RequestsLoading() {
  return (
    <div
      aria-label="Loading donation requests"
      className="space-y-8"
    >
      <div className="h-44 animate-pulse rounded-[9px] border border-[#EADAD7] bg-white" />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-80 animate-pulse rounded-[8px] border border-[#EADAD7] bg-white"
          />
        ))}
      </div>
    </div>
  );
}

async function DonationRequestsContent({
  searchParams,
}: PageProps) {
  await connection();

  const params = await searchParams;

  const rawBloodGroup = getSingleValue(
    params.bloodGroup
  );

  const bloodGroup = BLOOD_GROUPS.some(
    (group) => group === rawBloodGroup
  )
    ? rawBloodGroup
    : "";

  const district = getSingleValue(
    params.district
  )
    .trim()
    .slice(0, 100);

  const upazila = getSingleValue(
    params.upazila
  )
    .trim()
    .slice(0, 100);

  const page = getPageNumber(
    getSingleValue(params.page)
  );

  const filters = {
    bloodGroup,
    district,
    upazila,
  };

  const hasActiveFilters = Boolean(
    bloodGroup || district || upazila
  );

  const apiUrl = (
    process.env.API_URL || "http://localhost:5000"
  ).replace(/\/$/, "");

  const queryString = buildQueryString(
    filters,
    page
  );

  let result: DonationRequestsResponse | null = null;
  let error = false;

  try {
    const response = await fetch(
      `${apiUrl}/api/donation-requests?${queryString}&limit=9`,
      {
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error(
        `Donation requests API returned ${response.status}`
      );
    }

    const data: DonationRequestsResponse =
      await response.json();

    if (
      !data.success ||
      !Array.isArray(data.data) ||
      !data.pagination
    ) {
      throw new Error(
        "Invalid donation requests API response."
      );
    }

    result = data;
  } catch (fetchError) {
    console.error(
      "Donation requests fetch failed:",
      fetchError
    );

    error = true;
  }

  return (
    <>
      <DonationRequestFilters
        key={`${bloodGroup}|${district}|${upazila}`}
        bloodGroup={bloodGroup}
        district={district}
        upazila={upazila}
      />

      {error || !result ? (
        <div className="rounded-[8px] border border-[#EADAD7] bg-white px-6 py-16 text-center">
          <Droplets className="mx-auto size-11 text-[#B91C1C]" />

          <h2 className="mt-5 font-sans text-xl font-bold text-[#1F2937]">
            Unable to Load Requests
          </h2>

          <p className="mt-3 font-sans text-sm text-[#64748B]">
            Donation requests are temporarily unavailable.
            Please try again later.
          </p>
        </div>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="font-sans text-sm text-[#64748B]">
              <span className="font-bold text-[#1F2937]">
                {result.pagination.total}
              </span>{" "}
              pending donation{" "}
              {result.pagination.total === 1
                ? "request"
                : "requests"}
              {hasActiveFilters
                ? " matching your filters"
                : ""}
            </p>

            {result.pagination.totalPages > 0 && (
              <span className="font-sans text-sm text-[#64748B]">
                Page {result.pagination.page} of{" "}
                {result.pagination.totalPages}
              </span>
            )}
          </div>

          {result.data.length === 0 ? (
            <div className="rounded-[8px] border border-[#EADAD7] bg-white px-6 py-16 text-center">
              <Droplets className="mx-auto size-11 text-[#B91C1C]" />

              <h2 className="mt-5 font-sans text-xl font-bold text-[#1F2937]">
                No Requests Found
              </h2>

              <p className="mt-3 font-sans text-sm leading-7 text-[#64748B]">
                {hasActiveFilters
                  ? "No pending donation requests match your filters. Try changing or resetting them."
                  : "There are no pending donation requests at the moment."}
              </p>

              {hasActiveFilters && (
                <Link
                  href="/donation-requests"
                  className="mt-6 inline-flex min-h-11 items-center justify-center rounded-[5px] bg-[#B91C1C] px-6 font-sans text-sm font-bold text-white transition-colors hover:bg-[#991B1B]"
                >
                  Clear All Filters
                </Link>
              )}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {result.data.map((request) => (
                <DonationRequestCard
                  key={request._id}
                  request={request}
                />
              ))}
            </div>
          )}

          {result.pagination.totalPages > 1 && (
            <nav
              aria-label="Donation requests pagination"
              className="mt-10 flex items-center justify-center gap-3"
            >
              {page > 1 ? (
                <Link
                  href={`/donation-requests?${buildQueryString(
                    filters,
                    page - 1
                  )}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-5 font-sans text-sm font-semibold text-[#1F2937] hover:bg-[#FFF0EE]"
                >
                  <ArrowLeft className="size-4" />
                  Previous
                </Link>
              ) : (
                <span className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] px-5 font-sans text-sm text-[#94A3B8]">
                  <ArrowLeft className="size-4" />
                  Previous
                </span>
              )}

              {page < result.pagination.totalPages ? (
                <Link
                  href={`/donation-requests?${buildQueryString(
                    filters,
                    page + 1
                  )}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[5px] bg-[#B91C1C] px-5 font-sans text-sm font-semibold text-white hover:bg-[#991B1B]"
                >
                  Next
                  <ArrowRight className="size-4" />
                </Link>
              ) : (
                <span className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] px-5 font-sans text-sm text-[#94A3B8]">
                  Next
                  <ArrowRight className="size-4" />
                </span>
              )}
            </nav>
          )}
        </>
      )}
    </>
  );
}

export default function DonationRequestsPage(
  props: PageProps
) {
  return (
    <main className="flex-1 bg-[#FFF7F5] py-16 md:py-24">
      <div className="lifedrop-container">
        <div className="mb-12 max-w-2xl">
          <span className="inline-flex rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 font-sans text-xs font-bold tracking-wider text-[#B91C1C]">
            SAVE A LIFE
          </span>

          <h1 className="mt-5 font-sans text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl md:text-5xl">
            Blood Donation{" "}
            <span className="text-[#B91C1C]">
              Requests.
            </span>
          </h1>

          <p className="mt-5 font-sans text-base leading-8 text-[#64748B]">
            Find people who need blood donations and take
            the first step toward making a difference.
          </p>
        </div>

        <Suspense fallback={<RequestsLoading />}>
          <DonationRequestsContent
            searchParams={props.searchParams}
          />
        </Suspense>
      </div>
    </main>
  );
}