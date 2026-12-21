
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";

import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  Droplets,
  Hospital,
  MapPin,
  MessageSquareText,
  UserRound,
} from "lucide-react";

interface DonationRequest {
  _id: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: string;
}

interface DonationRequestResponse {
  success: boolean;
  data: DonationRequest;
}

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

function formatDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Hospital;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-[7px] border border-[#F0E5E2] bg-[#FFFBFA] p-4">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
        <Icon className="size-5 text-[#B91C1C]" />
      </div>

      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold leading-6 text-[#1F2937]">
          {value}
        </p>
      </div>
    </div>
  );
}

function DetailsLoading() {
  return (
    <div
      aria-label="Loading donation request details"
      className="animate-pulse rounded-[10px] border border-[#EADAD7] bg-white p-6 md:p-9"
    >
      <div className="h-16 w-16 rounded-[7px] bg-[#F1CBC7]" />
      <div className="mt-7 h-8 max-w-sm rounded-[5px] bg-[#F4E5E2]" />

      <div className="mt-9 grid gap-4 sm:grid-cols-2">
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <div
            key={item}
            className="h-24 rounded-[7px] bg-[#FFF0EE]"
          />
        ))}
      </div>
    </div>
  );
}

async function DonationRequestDetails({
  params,
}: PageProps) {
  await connection();

  const { id } = await params;

  if (!/^[a-fA-F0-9]{24}$/.test(id)) {
    return (
      <div className="rounded-[10px] border border-[#EADAD7] bg-white px-6 py-16 text-center">
        <Droplets className="mx-auto size-12 text-[#B91C1C]" />

        <h2 className="mt-5 text-xl font-bold text-[#1F2937]">
          Invalid Donation Request
        </h2>

        <p className="mt-3 text-sm text-[#64748B]">
          This donation request link is not valid.
        </p>
      </div>
    );
  }

  const apiUrl = (
    process.env.API_URL || "http://localhost:5000"
  ).replace(/\/$/, "");

  let request: DonationRequest;

  try {
    const response = await fetch(
      `${apiUrl}/api/donation-requests/${id}`,
      {
        cache: "no-store",
      }
    );

    if (response.status === 404) {
      return (
        <div className="rounded-[10px] border border-[#EADAD7] bg-white px-6 py-16 text-center">
          <Droplets className="mx-auto size-12 text-[#B91C1C]" />

          <h2 className="mt-5 text-xl font-bold text-[#1F2937]">
            Donation Request Not Found
          </h2>

          <p className="mt-3 text-sm text-[#64748B]">
            This request may have been removed or is no
            longer publicly available.
          </p>
        </div>
      );
    }

    if (!response.ok) {
      throw new Error("Failed to load donation request.");
    }

    const result: DonationRequestResponse =
      await response.json();

    if (
      !result.success ||
      !result.data ||
      result.data._id !== id
    ) {
      throw new Error("Invalid donation request response.");
    }

    request = result.data;
  } catch (error) {
    console.error("Donation request details error:", error);

    return (
      <div className="rounded-[10px] border border-[#EADAD7] bg-white px-6 py-16 text-center">
        <Droplets className="mx-auto size-12 text-[#B91C1C]" />

        <h2 className="mt-5 text-xl font-bold text-[#1F2937]">
          Unable to Load Request
        </h2>

        <p className="mt-3 text-sm text-[#64748B]">
          Something went wrong while loading the request.
          Please try again later.
        </p>
      </div>
    );
  }

  return (
    <article className="overflow-hidden rounded-[10px] border border-[#EADAD7] bg-white shadow-[0_12px_40px_rgba(31,41,55,0.04)]">
      <div className="border-b border-[#F0E5E2] p-6 md:p-9">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="flex size-18 shrink-0 items-center justify-center rounded-[8px] border border-[#F1CBC7] bg-[#FFF0EE]">
              <span className="text-2xl font-extrabold text-[#B91C1C]">
                {request.bloodGroup}
              </span>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
                Blood Needed
              </p>

              <h2 className="mt-1 text-xl font-extrabold text-[#1F2937] sm:text-2xl">
                {request.recipientName}
              </h2>
            </div>
          </div>

          <span className="rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-4 py-2 text-xs font-bold capitalize text-[#B91C1C]">
            {request.status}
          </span>
        </div>

        <p className="mt-6 text-sm leading-7 text-[#64748B]">
          Review the donation details below to understand
          where and when blood is needed.
        </p>
      </div>

      <div className="p-6 md:p-9">
        <h3 className="text-lg font-extrabold text-[#1F2937]">
          Donation Information
        </h3>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <InfoItem
            icon={UserRound}
            label="Recipient"
            value={request.recipientName}
          />

          <InfoItem
            icon={Droplets}
            label="Blood Group"
            value={request.bloodGroup}
          />

          <InfoItem
            icon={Hospital}
            label="Hospital"
            value={request.hospitalName}
          />

          <InfoItem
            icon={MapPin}
            label="District & Upazila"
            value={`${request.recipientUpazila}, ${request.recipientDistrict}`}
          />

          <InfoItem
            icon={CalendarDays}
            label="Donation Date"
            value={formatDate(request.donationDate)}
          />

          <InfoItem
            icon={Clock3}
            label="Donation Time"
            value={request.donationTime}
          />
        </div>

        <div className="mt-5 rounded-[7px] border border-[#F0E5E2] bg-[#FFFBFA] p-5">
          <div className="flex items-center gap-2">
            <MapPin className="size-5 text-[#B91C1C]" />

            <h3 className="text-sm font-bold text-[#1F2937]">
              Full Donation Address
            </h3>
          </div>

          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#64748B]">
            {request.fullAddress}
          </p>
        </div>

        <div className="mt-5 rounded-[7px] border border-[#F0E5E2] bg-[#FFFBFA] p-5">
          <div className="flex items-center gap-2">
            <MessageSquareText className="size-5 text-[#B91C1C]" />

            <h3 className="text-sm font-bold text-[#1F2937]">
              Request Message
            </h3>
          </div>

          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#64748B]">
            {request.requestMessage}
          </p>
        </div>

        <div className="mt-7 rounded-[7px] border border-[#F1CBC7] bg-[#FFF7F5] p-5">
          <h3 className="text-sm font-bold text-[#B91C1C]">
            Want to Help?
          </h3>

          <p className="mt-2 text-sm leading-7 text-[#64748B]">
            Check the blood group, location and donation
            date before offering help. Donor participation
            will be available when the donation workflow
            is implemented.
          </p>
        </div>
      </div>
    </article>
  );
}

export default function DonationRequestDetailsPage(
  props: PageProps
) {
  return (
    <main className="flex-1 bg-[#FFF7F5] py-14 md:py-20">
      <div className="lifedrop-container">
        <Link
          href="/donation-requests"
          className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-5 text-sm font-semibold text-[#1F2937] transition-colors hover:bg-[#FFF0EE]"
        >
          <ArrowLeft className="size-4" />
          Back to Requests
        </Link>

        <div className="mb-9 mt-9">
          <span className="inline-flex rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 text-xs font-bold tracking-wider text-[#B91C1C]">
            DONATION DETAILS
          </span>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
            Donation Request{" "}
            <span className="text-[#B91C1C]">Details.</span>
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#64748B] sm:text-base">
            Every donation starts with someone willing
            to make a difference.
          </p>
        </div>

        <div className="max-w-4xl">
          <Suspense fallback={<DetailsLoading />}>
            <DonationRequestDetails params={props.params} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}