
import Link from "next/link";
import { connection } from "next/server";

import {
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
  status: "pending";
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

async function getDonationRequests(): Promise<{
  requests: DonationRequest[];
  error: boolean;
}> {
  const apiUrl = (
    process.env.API_URL || "http://localhost:5000"
  ).replace(/\/$/, "");

  try {
    const response = await fetch(
      `${apiUrl}/api/donation-requests?page=1&limit=3`,
      {
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return { requests: [], error: true };
    }

    const result: DonationRequestsResponse =
      await response.json();

    if (!result.success || !Array.isArray(result.data)) {
      return { requests: [], error: true };
    }

    return {
      requests: result.data,
      error: false,
    };
  } catch (error) {
    console.error("Failed to load donation requests:", error);

    return {
      requests: [],
      error: true,
    };
  }
}

function formatDonationDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export default async function DonationRequestsPreview() {
  // Wait until an actual request before fetching dynamic data.
  // The parent Suspense boundary handles the loading state.
  await connection();

  const { requests, error } = await getDonationRequests();

  return (
    <section
      aria-labelledby="donation-requests-title"
      className="bg-[#FFF7F5] py-20 md:py-28"
    >
      <div className="lifedrop-container">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 font-sans text-xs font-bold tracking-wider text-[#B91C1C]">
              DONATION REQUESTS
            </span>

            <h2
              id="donation-requests-title"
              className="mt-5 font-sans text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl"
            >
              Someone Needs
              <span className="text-[#B91C1C]"> Your Help.</span>
            </h2>

            <p className="mt-4 font-sans text-sm leading-7 text-[#64748B] sm:text-base">
              Explore current blood donation requests and help connect
              someone in need with the right support.
            </p>
          </div>

          <Link
            href="/donation-requests"
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-[5px] border border-[#EADAD7] bg-white px-5 font-sans text-sm font-semibold text-[#1F2937] transition-colors hover:border-[#D8A5A0] hover:bg-[#FFF0EE]"
          >
            View All Requests
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {error ? (
          <div className="mt-12 rounded-[8px] border border-[#EADAD7] bg-white px-6 py-14 text-center">
            <Droplets className="mx-auto size-10 text-[#B91C1C]" />

            <h3 className="mt-4 font-sans text-lg font-bold">
              Requests are temporarily unavailable
            </h3>

            <p className="mt-2 font-sans text-sm text-[#64748B]">
              We couldn&apos;t load donation requests right now.
              Please try again later.
            </p>
          </div>
        ) : requests.length === 0 ? (
          <div className="mt-12 rounded-[8px] border border-[#EADAD7] bg-white px-6 py-14 text-center">
            <Droplets className="mx-auto size-10 text-[#B91C1C]" />

            <h3 className="mt-4 font-sans text-lg font-bold">
              No Pending Requests
            </h3>

            <p className="mt-2 font-sans text-sm text-[#64748B]">
              There are no pending blood donation requests
              at the moment.
            </p>
          </div>
        ) : (
          <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {requests.map((request) => (
              <article
                key={request._id}
                className="flex flex-col rounded-[8px] border border-[#EADAD7] bg-white p-6 shadow-[0_8px_30px_rgba(31,41,55,0.03)] transition-all duration-300 hover:-translate-y-1 hover:border-[#E8B8B3] hover:shadow-[0_16px_40px_rgba(185,28,28,0.07)]"
              >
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

                <h3 className="mt-6 font-sans text-lg font-bold text-[#1F2937]">
                  {request.recipientName}
                </h3>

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
                      {formatDonationDate(request.donationDate)}
                    </span>
                  </p>

                  <p className="flex items-start gap-2 font-sans text-sm leading-6 text-[#64748B]">
                    <Clock3 className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />
                    <span>{request.donationTime}</span>
                  </p>
                </div>

                <Link
                  href={`/donation-requests/${request._id}`}
                  className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-[5px] border border-[#B91C1C] bg-[#B91C1C] px-5 font-sans text-sm font-bold text-white transition-colors hover:bg-[#991B1B]"
                >
                  View Details
                  <ArrowRight className="size-4" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}