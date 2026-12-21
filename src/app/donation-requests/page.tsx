
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";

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

interface PageProps {
  searchParams: Promise<{
    page?: string | string[];
  }>;
}

function formatDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

async function DonationRequestsList({
  searchParams,
}: PageProps) {
  await connection();

  const params = await searchParams;

  const rawPage = Array.isArray(params.page)
    ? params.page[0]
    : params.page;

  const parsedPage = Number(rawPage ?? 1);

  const page =
    Number.isSafeInteger(parsedPage) && parsedPage > 0
      ? parsedPage
      : 1;

  const apiUrl = (
    process.env.API_URL || "http://localhost:5000"
  ).replace(/\/$/, "");

  let result: DonationRequestsResponse | null = null;

  try {
    const response = await fetch(
      `${apiUrl}/api/donation-requests?page=${page}&limit=9`,
      {
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch donation requests.");
    }

    const data: DonationRequestsResponse =
      await response.json();

    if (!data.success || !Array.isArray(data.data)) {
      throw new Error("Invalid donation requests response.");
    }

    result = data;
  } catch (error) {
    console.error("Donation requests fetch failed:", error);

    return (
      <div className="rounded-[8px] border border-[#EADAD7] bg-white px-6 py-16 text-center">
        <Droplets className="mx-auto size-11 text-[#B91C1C]" />

        <h2 className="mt-5 text-xl font-bold text-[#1F2937]">
          Unable to Load Requests
        </h2>

        <p className="mt-3 text-sm text-[#64748B]">
          Donation requests are temporarily unavailable.
          Please try again later.
        </p>
      </div>
    );
  }

  const requests = result.data;
  const pagination = result.pagination;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">
          <span className="font-bold text-[#1F2937]">
            {pagination.total}
          </span>{" "}
          pending donation{" "}
          {pagination.total === 1 ? "request" : "requests"}
        </p>

        {pagination.totalPages > 0 && (
          <span className="text-sm text-[#64748B]">
            Page {pagination.page} of {pagination.totalPages}
          </span>
        )}
      </div>

      {requests.length === 0 ? (
        <div className="rounded-[8px] border border-[#EADAD7] bg-white px-6 py-16 text-center">
          <Droplets className="mx-auto size-11 text-[#B91C1C]" />

          <h2 className="mt-5 text-xl font-bold text-[#1F2937]">
            No Requests Found
          </h2>

          <p className="mt-3 text-sm text-[#64748B]">
            There are no pending donation requests to display
            on this page.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {requests.map((request) => (
            <article
              key={request._id}
              className="flex flex-col rounded-[8px] border border-[#EADAD7] bg-white p-6 shadow-[0_8px_30px_rgba(31,41,55,0.03)] transition-all duration-300 hover:-translate-y-1 hover:border-[#E8B8B3] hover:shadow-[0_16px_40px_rgba(185,28,28,0.07)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex size-15 items-center justify-center rounded-[7px] border border-[#F3DEDA] bg-[#FFF0EE]">
                  <span className="text-xl font-extrabold text-[#B91C1C]">
                    {request.bloodGroup}
                  </span>
                </div>

                <span className="rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-3 py-1.5 text-xs font-semibold text-[#B91C1C]">
                  Pending
                </span>
              </div>

              <h2 className="mt-6 text-lg font-bold text-[#1F2937]">
                {request.recipientName}
              </h2>

              <div className="mt-5 flex flex-1 flex-col gap-3">
                <p className="flex items-start gap-2 text-sm leading-6 text-[#64748B]">
                  <Hospital className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />
                  <span>{request.hospitalName}</span>
                </p>

                <p className="flex items-start gap-2 text-sm leading-6 text-[#64748B]">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />
                  <span>
                    {request.recipientUpazila},{" "}
                    {request.recipientDistrict}
                  </span>
                </p>

                <p className="flex items-start gap-2 text-sm leading-6 text-[#64748B]">
                  <CalendarDays className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />
                  <span>{formatDate(request.donationDate)}</span>
                </p>

                <p className="flex items-start gap-2 text-sm leading-6 text-[#64748B]">
                  <Clock3 className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />
                  <span>{request.donationTime}</span>
                </p>
              </div>

              <Link
                href={`/donation-requests/${request._id}`}
                className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-5 text-sm font-bold text-white transition-colors hover:bg-[#991B1B]"
              >
                View Details
                <ArrowRight className="size-4" />
              </Link>
            </article>
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <nav
          aria-label="Donation requests pagination"
          className="mt-10 flex items-center justify-center gap-3"
        >
          {page > 1 ? (
            <Link
              href={`/donation-requests?page=${page - 1}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-5 text-sm font-semibold text-[#1F2937] hover:bg-[#FFF0EE]"
            >
              <ArrowLeft className="size-4" />
              Previous
            </Link>
          ) : (
            <span className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] px-5 text-sm text-[#94A3B8]">
              <ArrowLeft className="size-4" />
              Previous
            </span>
          )}

          {page < pagination.totalPages ? (
            <Link
              href={`/donation-requests?page=${page + 1}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-[5px] bg-[#B91C1C] px-5 text-sm font-semibold text-white hover:bg-[#991B1B]"
            >
              Next
              <ArrowRight className="size-4" />
            </Link>
          ) : (
            <span className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] px-5 text-sm text-[#94A3B8]">
              Next
              <ArrowRight className="size-4" />
            </span>
          )}
        </nav>
      )}
    </>
  );
}

function RequestsLoading() {
  return (
    <div
      aria-label="Loading donation requests"
      className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"
    >
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-80 animate-pulse rounded-[8px] border border-[#EADAD7] bg-white"
        />
      ))}
    </div>
  );
}

export default function DonationRequestsPage(
  props: PageProps
) {
  return (
    <main className="flex-1 bg-[#FFF7F5] py-16 md:py-24">
      <div className="lifedrop-container">
        <div className="mb-12 max-w-2xl">
          <span className="inline-flex rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 text-xs font-bold tracking-wider text-[#B91C1C]">
            SAVE A LIFE
          </span>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl md:text-5xl">
            Blood Donation{" "}
            <span className="text-[#B91C1C]">Requests.</span>
          </h1>

          <p className="mt-5 text-base leading-8 text-[#64748B]">
            Find people who need blood donations and take
            the first step toward making a difference.
          </p>
        </div>

        <Suspense fallback={<RequestsLoading />}>
          <DonationRequestsList
            searchParams={props.searchParams}
          />
        </Suspense>
      </div>
    </main>
  );
}