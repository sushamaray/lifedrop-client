"use client";

import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  Hospital,
  LoaderCircle,
  MapPin,
  Pencil,
  Trash2,
  XCircle,
} from "lucide-react";

export type DonationRequestStatus =
  | "pending"
  | "inprogress"
  | "done"
  | "canceled";

export type FinalDonationStatus =
  | "done"
  | "canceled";

export interface DonationRequest {
  _id: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  status: DonationRequestStatus;
  requesterId?: string;
  requesterName?: string;
  requesterEmail?: string;
  donorId?: string | null;
  donorName?: string | null;
  donorEmail?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface DonationRequestsResponse {
  success: boolean;
  data: DonationRequest[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  message?: string;
}

interface DonationRequestsTableProps {
  requests: DonationRequest[];
  busyRequestId?: string | null;
  onDelete?: (
    request: DonationRequest
  ) => void | Promise<void>;
  onStatusChange?: (
    request: DonationRequest,
    status: FinalDonationStatus
  ) => void | Promise<void>;
  allowEdit?: boolean;
  allowDelete?: boolean;
  allowStatusChange?: boolean;
}

const statusStyles: Record<
  DonationRequestStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Pending",
    className:
      "border-amber-200 bg-amber-50 text-amber-700",
  },
  inprogress: {
    label: "In Progress",
    className:
      "border-blue-200 bg-blue-50 text-blue-700",
  },
  done: {
    label: "Done",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  canceled: {
    label: "Canceled",
    className:
      "border-red-200 bg-red-50 text-red-700",
  },
};

const actionClass =
  "inline-flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-[5px] border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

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

function formatTime(value: string): string {
  const [hours, minutes] = value
    .split(":")
    .map(Number);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return value;
  }

  const period = hours >= 12 ? "PM" : "AM";
  const displayHour = hours % 12 || 12;

  return `${displayHour}:${String(
    minutes
  ).padStart(2, "0")} ${period}`;
}

function StatusBadge({
  status,
}: {
  status: DonationRequestStatus;
}) {
  const style = statusStyles[status];

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-[5px] border px-2.5 py-1.5 text-xs font-bold ${style.className}`}
    >
      {style.label}
    </span>
  );
}

export default function DonationRequestsTable({
  requests,
  busyRequestId = null,
  onDelete,
  onStatusChange,
  allowEdit = false,
  allowDelete = false,
  allowStatusChange = false,
}: DonationRequestsTableProps) {
  if (requests.length === 0) {
    return null;
  }

  const isBusy = busyRequestId !== null;

  return (
    <div className="w-full min-w-0 max-w-full overflow-hidden rounded-[9px] border border-[#EADAD7] bg-white shadow-[0_8px_30px_rgba(31,41,55,0.03)]">
      <div
        role="region"
        aria-label="Donation requests table"
        tabIndex={0}
        className="w-full overflow-x-auto"
      >
        <table className="w-full min-w-[950px] border-collapse text-left">
          <thead className="border-b border-[#EADAD7] bg-[#FFF0EE]">
            <tr>
              {[
                "Recipient",
                "Blood Group",
                "Donation Schedule",
                "Status",
                "Donor Information",
                "Actions",
              ].map((heading) => (
                <th
                  key={heading}
                  scope="col"
                  className="whitespace-nowrap px-5 py-4 text-xs font-bold text-[#1F2937]"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#F0E5E2]">
            {requests.map((request) => {
              const isPending =
                request.status === "pending";

              const isInProgress =
                request.status === "inprogress";

              const isCurrentRequestBusy =
                busyRequestId === request._id;

              return (
                <tr
                  key={request._id}
                  className="align-top transition-colors hover:bg-[#FFFBFA]"
                >
                  {/* Recipient Information */}
                  <td className="min-w-[200px] px-5 py-5">
                    <p className="break-words text-sm font-bold text-[#1F2937]">
                      {request.recipientName}
                    </p>

                    <div className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-[#64748B]">
                      <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#B91C1C]" />

                      <span>
                        {request.recipientUpazila},{" "}
                        {request.recipientDistrict}
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-[#64748B]">
                      <Hospital className="mt-0.5 size-3.5 shrink-0 text-[#B91C1C]" />

                      <span>
                        {request.hospitalName}
                      </span>
                    </div>
                  </td>

                  {/* Blood Group */}
                  <td className="px-5 py-5">
                    <span className="inline-flex min-h-10 min-w-12 items-center justify-center rounded-[6px] bg-[#FFF0EE] px-3 text-sm font-extrabold text-[#B91C1C]">
                      {request.bloodGroup}
                    </span>
                  </td>

                  {/* Donation Schedule */}
                  <td className="min-w-[155px] px-5 py-5">
                    <div className="flex items-center gap-2 whitespace-nowrap text-xs font-semibold text-[#1F2937]">
                      <CalendarDays className="size-4 shrink-0 text-[#B91C1C]" />

                      {formatDate(
                        request.donationDate
                      )}
                    </div>

                    <div className="mt-3 flex items-center gap-2 whitespace-nowrap text-xs text-[#64748B]">
                      <Clock3 className="size-4 shrink-0 text-[#B91C1C]" />

                      {formatTime(
                        request.donationTime
                      )}
                    </div>
                  </td>

                  {/* Donation Status */}
                  <td className="px-5 py-5">
                    <StatusBadge
                      status={request.status}
                    />
                  </td>

                  {/* Assigned Donor */}
                  <td className="min-w-[175px] max-w-[220px] px-5 py-5">
                    {isInProgress &&
                    request.donorName ? (
                      <div>
                        <p className="break-words text-xs font-bold text-[#1F2937]">
                          {request.donorName}
                        </p>

                        {request.donorEmail && (
                          <p className="mt-1.5 break-all text-xs leading-5 text-[#64748B]">
                            {request.donorEmail}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-[#64748B]">
                        {isPending
                          ? "Not assigned"
                          : isInProgress
                            ? "Unavailable"
                            : "—"}
                      </span>
                    )}
                  </td>

                  {/* Request Actions */}
                  <td className="min-w-[185px] px-5 py-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/donation-requests/${request._id}`}
                        className={`${actionClass} border-[#EADAD7] bg-white text-[#1F2937] hover:bg-[#FFF7F5]`}
                        aria-label={`View request for ${request.recipientName}`}
                      >
                        <Eye className="size-3.5" />
                        View
                      </Link>

                      {isPending && allowEdit && (
                        <Link
                          href={`/dashboard/edit-donation-request/${request._id}`}
                          className={`${actionClass} border-[#F1CBC7] bg-[#FFF7F5] text-[#B91C1C] hover:bg-[#FFF0EE]`}
                          aria-label={`Edit request for ${request.recipientName}`}
                        >
                          <Pencil className="size-3.5" />
                          Edit
                        </Link>
                      )}

                      {isPending &&
                        allowDelete &&
                        onDelete && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void onDelete(request)
                            }
                            className={`${actionClass} border-[#B91C1C] bg-[#B91C1C] text-white hover:bg-[#991B1B]`}
                            aria-label={`Delete request for ${request.recipientName}`}
                          >
                            <Trash2 className="size-3.5" />
                            Delete
                          </button>
                        )}

                      {isInProgress &&
                        allowStatusChange &&
                        onStatusChange && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void onStatusChange(
                                  request,
                                  "done"
                                )
                              }
                              className={`${actionClass} border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}
                              aria-label={`Mark request for ${request.recipientName} as done`}
                            >
                              <CheckCircle2 className="size-3.5" />
                              Done
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void onStatusChange(
                                  request,
                                  "canceled"
                                )
                              }
                              className={`${actionClass} border-red-200 bg-red-50 text-red-700 hover:bg-red-100`}
                              aria-label={`Cancel request for ${request.recipientName}`}
                            >
                              <XCircle className="size-3.5" />
                              Cancel
                            </button>
                          </>
                        )}
                    </div>

                    {isCurrentRequestBusy && (
                      <p
                        role="status"
                        className="mt-3 flex items-center gap-2 text-xs text-[#64748B]"
                      >
                        <LoaderCircle className="size-3.5 animate-spin text-[#B91C1C]" />
                        Processing...
                      </p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="border-t border-[#EADAD7] bg-[#FFFBFA] px-4 py-3 text-center text-[11px] text-[#64748B] xl:hidden">
        Scroll horizontally to view all request details
        and actions.
      </div>
    </div>
  );
}