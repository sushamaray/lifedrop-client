
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ApiRequestError,
  authenticatedFetch,
} from "@/lib/authenticated-api";

import { useSession } from "@/lib/auth-client";

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Droplets,
  Eye,
  Hospital,
  LoaderCircle,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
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
  status: "pending" | "inprogress" | "done" | "canceled";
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
  message?: string;
}

const PAGE_LIMIT = 10;

function formatDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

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

function formatStatus(
  status: DonationRequest["status"]
): string {
  if (status === "inprogress") {
    return "In Progress";
  }

  return (
    status.charAt(0).toUpperCase() +
    status.slice(1)
  );
}

function isValidRequestId(id: string): boolean {
  return /^[a-f\d]{24}$/i.test(id);
}

export default function MyDonationRequestsPage() {
  const router = useRouter();

  const { data: session, isPending } = useSession();

  const user = session?.user;

  const [requests, setRequests] = useState<
    DonationRequest[]
  >([]);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] =
    useState("");

  const [deletingId, setDeletingId] = useState<
    string | null
  >(null);

  const canAccess =
    !isPending &&
    Boolean(session?.session && user) &&
    user?.role === "donor" &&
    user?.status === "active";

  useEffect(() => {
    if (!isPending && !session?.session) {
      router.replace("/login");
    }
  }, [isPending, session?.session, router]);

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await authenticatedFetch(
        `/api/donation-requests/my?page=${page}&limit=${PAGE_LIMIT}`
      );

      if (!response.ok) {
        let message =
          "Unable to load your donation requests.";

        if (response.status === 401) {
          message =
            "Your session has expired. Please sign in again.";
        } else if (response.status === 403) {
          message =
            "You do not have permission to view these requests.";
        }

        throw new ApiRequestError(
          message,
          response.status
        );
      }

      const result: DonationRequestsResponse =
        await response.json();

      if (
        !result.success ||
        !Array.isArray(result.data) ||
        !result.pagination
      ) {
        throw new Error(
          "Invalid donation requests response."
        );
      }

      // Return to the previous page if the current
      // page becomes empty after a deletion.
      if (
        page > 1 &&
        result.pagination.totalPages < page
      ) {
        setPage(Math.max(1, result.pagination.totalPages));
        return;
      }

      setRequests(result.data);
      setTotal(result.pagination.total);
      setTotalPages(result.pagination.totalPages);
    } catch (caughtError) {
      setRequests([]);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!canAccess) {
      setIsLoading(false);
      return;
    }

    void loadRequests();
  }, [isPending, canAccess, loadRequests]);

  async function handleDelete(
    request: DonationRequest
  ) {
    if (
      !canAccess ||
      deletingId ||
      request.status !== "pending" ||
      !isValidRequestId(request._id)
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete the donation request for "${request.recipientName}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    setDeletingId(request._id);
    setError("");
    setSuccessMessage("");

    try {
      const response = await authenticatedFetch(
        `/api/donation-requests/${request._id}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json().catch(
        () => null
      );

      if (!response.ok || !result?.success) {
        let message =
          result?.message ||
          "Unable to delete this donation request.";

        if (response.status === 401) {
          message =
            "Your session has expired. Please sign in again.";
        } else if (response.status === 403) {
          message =
            "You do not have permission to delete this request.";
        } else if (response.status === 404) {
          message =
            "This request is no longer available for deletion. Please refresh the page.";
        }

        throw new ApiRequestError(
          message,
          response.status
        );
      }

      setSuccessMessage(
        "Donation request deleted successfully."
      );

      await loadRequests();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (
    isPending ||
    (!canAccess && !session?.session)
  ) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
        <LoaderCircle className="size-9 animate-spin text-[#B91C1C]" />
      </main>
    );
  }

  if (!canAccess) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5] px-4">
        <div className="w-full max-w-lg rounded-[9px] border border-[#EADAD7] bg-white p-8 text-center">
          <h1 className="text-xl font-extrabold text-[#1F2937]">
            Access Restricted
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#64748B]">
            Only active donor accounts can access
            this page.
          </p>

          <Link
            href="/dashboard"
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-[5px] bg-[#B91C1C] px-6 text-sm font-semibold text-white"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 bg-[#FFF7F5] py-14 md:py-20">
      <div className="lifedrop-container">
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-5 text-sm font-semibold text-[#1F2937] transition-colors hover:bg-[#FFF0EE]"
        >
          <ArrowLeft className="size-4" />
          Back to Dashboard
        </Link>

        {/* Page Header */}
        <div className="mb-10 mt-9 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 text-xs font-bold tracking-wider text-[#B91C1C]">
              DONOR WORKSPACE
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
              My Donation{" "}
              <span className="text-[#B91C1C]">
                Requests.
              </span>
            </h1>

            <p className="mt-4 text-sm leading-7 text-[#64748B] sm:text-base">
              View, edit and manage the blood donation
              requests you have created.
            </p>
          </div>

          <Link
            href="/dashboard/create-donation-request"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-6 text-sm font-bold text-white transition-colors hover:bg-[#991B1B]"
          >
            <Plus className="size-4" />
            Create New Request
          </Link>
        </div>

        {/* Count and Refresh */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <p className="text-sm text-[#64748B]">
            <span className="font-bold text-[#1F2937]">
              {total}
            </span>{" "}
            {total === 1 ? "request" : "requests"} created
          </p>

          <button
            type="button"
            onClick={() => {
              setSuccessMessage("");
              void loadRequests();
            }}
            disabled={isLoading || deletingId !== null}
            className="inline-flex min-h-10 items-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-4 text-xs font-semibold text-[#1F2937] transition-colors hover:bg-[#FFF0EE] disabled:opacity-50"
          >
            <RefreshCw className="size-4" />
            Refresh
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-[6px] border border-[#F1CBC7] bg-white px-5 py-4 text-sm text-[#B91C1C]"
          >
            {error}
          </div>
        )}

        {/* Success Message */}
        {successMessage && !error && (
          <div
            role="status"
            className="mb-6 rounded-[6px] border border-[#D4E9DD] bg-[#EFF8F2] px-5 py-4 text-sm font-semibold text-[#237347]"
          >
            {successMessage}
          </div>
        )}

        {/* Loading */}
        {isLoading ? (
          <div className="rounded-[9px] border border-[#EADAD7] bg-white px-6 py-16 text-center">
            <LoaderCircle className="mx-auto size-9 animate-spin text-[#B91C1C]" />
            <p className="mt-4 text-sm text-[#64748B]">
              Loading your donation requests...
            </p>
          </div>
        ) : error && requests.length === 0 ? (
          <div className="rounded-[9px] border border-[#EADAD7] bg-white px-6 py-14 text-center">
            <Droplets className="mx-auto size-10 text-[#B91C1C]" />

            <h2 className="mt-4 text-lg font-bold text-[#1F2937]">
              Unable to Load Requests
            </h2>

            <button
              type="button"
              onClick={() => void loadRequests()}
              className="mt-6 min-h-11 rounded-[5px] bg-[#B91C1C] px-6 text-sm font-semibold text-white"
            >
              Try Again
            </button>
          </div>
        ) : requests.length === 0 ? (
          /* Empty State */
          <div className="rounded-[9px] border border-[#EADAD7] bg-white px-6 py-16 text-center">
            <Droplets className="mx-auto size-11 text-[#B91C1C]" />

            <h2 className="mt-5 text-xl font-extrabold text-[#1F2937]">
              No Donation Requests Yet
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#64748B]">
              You haven&apos;t created any donation
              requests yet. Create one when someone
              needs blood donation support.
            </p>

            <Link
              href="/dashboard/create-donation-request"
              className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-[5px] bg-[#B91C1C] px-6 text-sm font-bold text-white"
            >
              <Plus className="size-4" />
              Create First Request
            </Link>
          </div>
        ) : (
          <>
            {/* Donation Request Cards */}
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {requests.map((request) => {
                const isPendingRequest =
                  request.status === "pending";

                const isDeleting =
                  deletingId === request._id;

                return (
                  <article
                    key={request._id}
                    className="flex flex-col rounded-[9px] border border-[#EADAD7] bg-white p-6 shadow-[0_8px_30px_rgba(31,41,55,0.03)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex size-14 items-center justify-center rounded-[7px] bg-[#FFF0EE] text-xl font-extrabold text-[#B91C1C]">
                        {request.bloodGroup}
                      </span>

                      <span className="rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-3 py-1.5 text-xs font-bold text-[#B91C1C]">
                        {formatStatus(request.status)}
                      </span>
                    </div>

                    <h2 className="mt-6 text-lg font-bold text-[#1F2937]">
                      {request.recipientName}
                    </h2>

                    <div className="mt-4 flex flex-1 flex-col gap-3">
                      <p className="flex items-start gap-2 text-sm text-[#64748B]">
                        <Hospital className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />
                        {request.hospitalName}
                      </p>

                      <p className="flex items-start gap-2 text-sm text-[#64748B]">
                        <MapPin className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />
                        {request.recipientUpazila},{" "}
                        {request.recipientDistrict}
                      </p>

                      <p className="flex items-start gap-2 text-sm text-[#64748B]">
                        <CalendarDays className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />
                        {formatDate(request.donationDate)}{" "}
                        at {request.donationTime}
                      </p>
                    </div>

                    {/* Pending Request Actions */}
                    {isPendingRequest && (
                      <div className="mt-7 grid grid-cols-3 gap-2 border-t border-[#F0E5E2] pt-5">
                        <Link
                          href={`/donation-requests/${request._id}`}
                          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[5px] border border-[#EADAD7] bg-white px-2 text-xs font-bold text-[#1F2937] transition-colors hover:bg-[#FFF7F5]"
                        >
                          <Eye className="size-4" />
                          View
                        </Link>

                        <Link
                          href={`/dashboard/edit-donation-request/${request._id}`}
                          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-2 text-xs font-bold text-[#B91C1C] transition-colors hover:bg-[#FFF0EE]"
                        >
                          <Pencil className="size-4" />
                          Edit
                        </Link>

                        <button
                          type="button"
                          onClick={() =>
                            void handleDelete(request)
                          }
                          disabled={deletingId !== null}
                          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[5px] bg-[#B91C1C] px-2 text-xs font-bold text-white transition-colors hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label={`Delete request for ${request.recipientName}`}
                        >
                          {isDeleting ? (
                            <>
                              <LoaderCircle className="size-4 animate-spin" />
                              Wait
                            </>
                          ) : (
                            <>
                              <Trash2 className="size-4" />
                              Delete
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {/* Other statuses are read-only */}
                    {!isPendingRequest && (
                      <p className="mt-7 border-t border-[#F0E5E2] pt-4 text-xs leading-6 text-[#64748B]">
                        This request can no longer be
                        edited or deleted.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <nav
                aria-label="My donation requests pagination"
                className="mt-10 flex items-center justify-center gap-4"
              >
                <button
                  type="button"
                  disabled={
                    page <= 1 ||
                    isLoading ||
                    deletingId !== null
                  }
                  onClick={() =>
                    setPage((current) => current - 1)
                  }
                  className="min-h-11 rounded-[5px] border border-[#EADAD7] bg-white px-5 text-sm font-semibold disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="text-sm text-[#64748B]">
                  Page {page} of {totalPages}
                </span>

                <button
                  type="button"
                  disabled={
                    page >= totalPages ||
                    isLoading ||
                    deletingId !== null
                  }
                  onClick={() =>
                    setPage((current) => current + 1)
                  }
                  className="min-h-11 rounded-[5px] bg-[#B91C1C] px-5 text-sm font-semibold text-white disabled:opacity-40"
                >
                  Next
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </main>
  );
}