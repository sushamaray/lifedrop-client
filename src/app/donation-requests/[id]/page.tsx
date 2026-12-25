"use client";

import {
  Suspense,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/lib/auth-client";

import {
  authenticatedFetch,
  ApiRequestError,
} from "@/lib/authenticated-api";

import type {
  DonationRequestStatus,
} from "@/components/dashboard/donation-requests-table";

import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Droplets,
  Hospital,
  LoaderCircle,
  Mail,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  UserRound,
  X,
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
  status: DonationRequestStatus;
  requesterId?: string;
  requesterName?: string;
  requesterEmail?: string;
  donorId?: string | null;
  donorName?: string | null;
  donorEmail?: string | null;
}

interface DonationRequestResponse {
  success: boolean;
  data: DonationRequest;
  message?: string;
}

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

const API_URL = (
  process.env.NEXT_PUBLIC_AUTH_URL ||
  "http://localhost:5000"
).replace(/\/$/, "");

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
    month: "long",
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

  return `${hours % 12 || 12}:${String(
    minutes
  ).padStart(2, "0")} ${
    hours >= 12 ? "PM" : "AM"
  }`;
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
    <div className="flex min-w-0 items-start gap-3 rounded-[7px] border border-[#F0E5E2] bg-[#FFFBFA] p-4">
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
      role="status"
      className="rounded-[10px] border border-[#EADAD7] bg-white px-6 py-16 text-center"
    >
      <LoaderCircle className="mx-auto size-9 animate-spin text-[#B91C1C]" />

      <p className="mt-4 text-sm text-[#64748B]">
        Loading donation request details...
      </p>
    </div>
  );
}

function ErrorState({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-[10px] border border-[#EADAD7] bg-white px-6 py-16 text-center"
    >
      <Droplets className="mx-auto size-12 text-[#B91C1C]" />

      <h2 className="mt-5 text-xl font-bold text-[#1F2937]">
        {title}
      </h2>

      <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#64748B]">
        {message}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 min-h-11 rounded-[5px] bg-[#B91C1C] px-6 text-sm font-bold text-white hover:bg-[#991B1B]"
        >
          Try Again
        </button>
      )}
    </div>
  );
}

function DonationRequestDetails({
  params,
}: PageProps) {
  const { id } = use(params);

  const router = useRouter();

  const {
    data: session,
    isPending,
  } = useSession();

  const user = session?.user;

  const isAuthenticated = Boolean(
    session?.session && user
  );

  const canAccess =
    !isPending &&
    isAuthenticated &&
    user?.status === "active";

  const userId = user?.id;

  const isValidId =
    /^[a-fA-F0-9]{24}$/.test(id);

  const [request, setRequest] =
    useState<DonationRequest | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [errorStatus, setErrorStatus] =
    useState<number | null>(null);

  const [successMessage, setSuccessMessage] =
    useState("");

  const [donationError, setDonationError] =
    useState("");

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const dialogRef =
    useRef<HTMLDialogElement | null>(null);

  const submitLock = useRef(false);

  const requestController =
    useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isPending && !isAuthenticated) {
      router.replace("/login");
    }
  }, [
    isPending,
    isAuthenticated,
    router,
  ]);

  const loadRequest = useCallback(async () => {
    if (!canAccess || !userId || !isValidId) {
      return;
    }

    requestController.current?.abort();

    const controller = new AbortController();

    requestController.current = controller;

    setIsLoading(true);
    setError("");
    setErrorStatus(null);
    setRequest(null);

    try {
      // First try the protected details endpoint.
      // Owners, assigned donors and managers
      // can access authorized request details.
      let response = await authenticatedFetch(
        `/api/donation-requests/${id}/details`,
        {
          signal: controller.signal,
        }
      );

      // An unrelated authenticated user may still
      // view a publicly available pending request.
      if (response.status === 403) {
        response = await fetch(
          `${API_URL}/api/donation-requests/${id}`,
          {
            cache: "no-store",
            credentials: "include",
            signal: controller.signal,
          }
        );
      }

      const result: DonationRequestResponse =
        await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        let message =
          result?.message ||
          "Unable to load this donation request.";

        if (response.status === 401) {
          message =
            "Your session has expired. Please sign in again.";
        } else if (response.status === 403) {
          message =
            "You do not have permission to view this request.";
        } else if (response.status === 404) {
          message =
            "This request does not exist or is not available to your account.";
        }

        throw new ApiRequestError(
          message,
          response.status
        );
      }

      if (
        !result.data ||
        result.data._id !== id ||
        !Object.prototype.hasOwnProperty.call(
          statusStyles,
          result.data.status
        )
      ) {
        throw new Error(
          "Invalid donation request response."
        );
      }

      if (!controller.signal.aborted) {
        setRequest(result.data);
      }
    } catch (caughtError) {
      if (controller.signal.aborted) {
        return;
      }

      setRequest(null);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong."
      );

      setErrorStatus(
        caughtError instanceof ApiRequestError
          ? caughtError.status
          : null
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [
    canAccess,
    userId,
    id,
    isValidId,
  ]);

  useEffect(() => {
    if (!canAccess || !isValidId) {
      requestController.current?.abort();
      setRequest(null);
      return;
    }

    setSuccessMessage("");
    setDonationError("");

    void loadRequest();

    return () => {
      requestController.current?.abort();
    };
  }, [
    canAccess,
    isValidId,
    loadRequest,
  ]);

  const isOwner = Boolean(
    request?.requesterId &&
    request.requesterId === userId
  );

  const canDonate =
    canAccess &&
    user?.role === "donor" &&
    request?.status === "pending" &&
    !isOwner;

  function openDonationDialog() {
    if (!canDonate || isSubmitting) {
      return;
    }

    setDonationError("");

    dialogRef.current?.showModal();
  }

  function closeDonationDialog() {
    if (submitLock.current) {
      return;
    }

    dialogRef.current?.close();

    setDonationError("");
  }

  async function handleConfirmDonation() {
    if (
      !canDonate ||
      !request ||
      submitLock.current
    ) {
      return;
    }

    submitLock.current = true;

    setIsSubmitting(true);
    setDonationError("");
    setSuccessMessage("");

    try {
      const response = await authenticatedFetch(
        `/api/donation-requests/${request._id}/donate`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({}),
        }
      );

      const result: DonationRequestResponse =
        await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        let message =
          result?.message ||
          "Unable to confirm your donation.";

        if (response.status === 401) {
          message =
            "Your session has expired. Please sign in again.";
        } else if (response.status === 403) {
          message =
            "You are not permitted to accept this request.";
        } else if (response.status === 409) {
          message =
            "This request is no longer pending. Close this dialog and refresh the page.";
        }

        throw new ApiRequestError(
          message,
          response.status
        );
      }

      dialogRef.current?.close();

      setSuccessMessage(
        "Donation confirmed successfully. Thank you for offering to save a life!"
      );

      await loadRequest();
    } catch (caughtError) {
      setDonationError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to confirm your donation."
      );
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  }

  if (isPending || !isAuthenticated) {
    return <DetailsLoading />;
  }

  if (!canAccess) {
    return (
      <ErrorState
        title="Account Restricted"
        message="Only active accounts can access donation request details."
      />
    );
  }

  if (!isValidId) {
    return (
      <ErrorState
        title="Invalid Donation Request"
        message="This donation request link is not valid."
      />
    );
  }

  if (isLoading) {
    return <DetailsLoading />;
  }

  if (error || !request) {
    return (
      <ErrorState
        title={
          errorStatus === 404
            ? "Donation Request Not Available"
            : errorStatus === 403
              ? "Access Restricted"
              : "Unable to Load Request"
        }
        message={
          error ||
          "This donation request is unavailable."
        }
        onRetry={() => void loadRequest()}
      />
    );
  }

  const status = statusStyles[request.status];

  return (
    <>
      {successMessage && (
        <div
          role="status"
          className="mb-6 flex items-start gap-3 rounded-[7px] border border-[#D4E9DD] bg-[#EFF8F2] p-5 text-sm font-semibold leading-6 text-[#237347]"
        >
          <CheckCircle2 className="mt-0.5 size-5 shrink-0" />

          {successMessage}
        </div>
      )}

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
      <article className="min-w-0 overflow-hidden rounded-[10px] border border-[#EADAD7] bg-white shadow-[0_12px_40px_rgba(31,41,55,0.04)]">

        {/* Request Header */}
        <div className="border-b border-[#F0E5E2] p-6 md:p-9">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex size-18 shrink-0 items-center justify-center rounded-[8px] border border-[#F1CBC7] bg-[#FFF0EE]">
                <span className="text-2xl font-extrabold text-[#B91C1C]">
                  {request.bloodGroup}
                </span>
              </div>

              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
                  Blood Donation Request
                </p>

                <h2 className="mt-1 break-words text-xl font-extrabold text-[#1F2937] sm:text-2xl">
                  {request.recipientName}
                </h2>
              </div>
            </div>

            <span
              className={`rounded-[5px] border px-4 py-2 text-xs font-bold ${status.className}`}
            >
              {status.label}
            </span>
          </div>

          <p className="mt-6 text-sm leading-7 text-[#64748B]">
            Review the donation details below to
            understand where and when blood is needed.
          </p>
        </div>

        <div className="p-6 md:p-9">

          {/* Donation Information */}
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
              value={formatDate(
                request.donationDate
              )}
            />

            <InfoItem
              icon={Clock3}
              label="Donation Time"
              value={formatTime(
                request.donationTime
              )}
            />
          </div>

          {/* Full Address */}
          <div className="mt-5 rounded-[7px] border border-[#F0E5E2] bg-[#FFFBFA] p-5">
            <div className="flex items-center gap-2">
              <MapPin className="size-5 text-[#B91C1C]" />

              <h3 className="text-sm font-bold text-[#1F2937]">
                Full Donation Address
              </h3>
            </div>

            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-[#64748B]">
              {request.fullAddress}
            </p>
          </div>

          {/* Request Message */}
          <div className="mt-5 rounded-[7px] border border-[#F0E5E2] bg-[#FFFBFA] p-5">
            <div className="flex items-center gap-2">
              <MessageSquareText className="size-5 text-[#B91C1C]" />

              <h3 className="text-sm font-bold text-[#1F2937]">
                Request Message
              </h3>
            </div>

            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-[#64748B]">
              {request.requestMessage}
            </p>
          </div>
        </div>
      </article>
        <aside className="grid min-w-0 gap-5" aria-label="Donation status and contacts">
          {/* Donation Action */}
          <div className="rounded-[10px] border border-[#EADAD7] bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#1F2937]">Request Status</h3>
              <span className={`rounded-[5px] border px-3 py-2 text-xs font-bold ${status.className}`}>{status.label}</span>
            </div>
            {canDonate ? (
              <>
                <h3 className="text-base font-bold text-[#B91C1C]">
                  Want to Help?
                </h3>

                <p className="mt-2 text-sm leading-7 text-[#64748B]">
                  Review the blood group, location
                  and donation schedule before
                  confirming your participation.
                </p>

                <button
                  type="button"
                  onClick={openDonationDialog}
                  className="mt-5 inline-flex w-full min-h-12 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-6 text-sm font-bold text-white transition-colors hover:bg-[#991B1B]"
                >
                  <Droplets className="size-5" />
                  Donate Blood
                </button>
              </>
            ) : (
              <>
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#B91C1C]">
                  <ShieldCheck className="size-5" />
                  Donation Status
                </h3>

                <p className="mt-2 text-sm leading-7 text-[#64748B]">
                  {request.status === "done"
                    ? "This donation request has been completed."
                    : request.status === "canceled"
                      ? "This donation request has been canceled."
                      : request.status === "inprogress"
                        ? "A donor has already accepted this request."
                        : isOwner
                          ? "You cannot accept your own donation request."
                          : "Only active donor accounts can accept donation requests."}
                </p>
              </>
            )}
          </div>

          {/* Authorized Requester Information */}
          {request.requesterName && (
            <section className="rounded-[10px] border border-[#EADAD7] bg-white p-5">
              <h3 className="text-lg font-extrabold text-[#1F2937]">
                Requester Information
              </h3>

              <div className="mt-4 grid gap-3">
                <InfoItem
                  icon={UserRound}
                  label="Requester Name"
                  value={request.requesterName}
                />

                {request.requesterEmail && (
                  <InfoItem
                    icon={Mail}
                    label="Requester Email"
                    value={request.requesterEmail}
                  />
                )}
              </div>
            </section>
          )}

          {/* Authorized Donor Information */}
          {request.donorName && (
            <section className="rounded-[10px] border border-[#EADAD7] bg-white p-5">
              <h3 className="text-lg font-extrabold text-[#1F2937]">
                Assigned Donor Information
              </h3>

              <div className="mt-4 grid gap-3">
                <InfoItem
                  icon={UserRound}
                  label="Donor Name"
                  value={request.donorName}
                />

                {request.donorEmail && (
                  <InfoItem
                    icon={Mail}
                    label="Donor Email"
                    value={request.donorEmail}
                  />
                )}
              </div>
            </section>
          )}

          {isOwner && (
            <Link
              href="/dashboard/my-donation-requests"
              className="inline-flex w-full justify-center min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-5 text-sm font-semibold text-[#1F2937] hover:bg-[#FFF0EE]"
            >
              <ArrowLeft className="size-4" />
              Back to My Requests
            </Link>
          )}
        </aside>
      </div>

      {/* Donation Confirmation Modal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="donation-dialog-title"
        onCancel={(event) => {
          if (submitLock.current) {
            event.preventDefault();
          }
        }}
        onClose={() => {
          setDonationError("");
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-[10px] border border-[#EADAD7] bg-white p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-[2px]"
      >
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex size-12 items-center justify-center rounded-[7px] bg-[#FFF0EE]">
              <Droplets className="size-6 text-[#B91C1C]" />
            </div>

            <button
              type="button"
              onClick={closeDonationDialog}
              disabled={isSubmitting}
              aria-label="Close donation confirmation"
              className="flex size-9 items-center justify-center rounded-[5px] text-[#64748B] hover:bg-[#FFF0EE] disabled:opacity-50"
            >
              <X className="size-5" />
            </button>
          </div>

          <h2
            id="donation-dialog-title"
            className="mt-5 text-xl font-extrabold text-[#1F2937]"
          >
            Confirm Blood Donation
          </h2>

          <p className="mt-3 text-sm leading-7 text-[#64748B]">
            You are offering to donate blood for{" "}
            <span className="font-bold text-[#1F2937]">
              {request.recipientName}
            </span>
            . Please confirm your information.
          </p>

          <div className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="donor-name"
                className="mb-2 block text-sm font-semibold text-[#1F2937]"
              >
                Donor Name
              </label>

              <input
                id="donor-name"
                type="text"
                value={user?.name || ""}
                readOnly
                className="min-h-12 w-full rounded-[5px] border border-[#EADAD7] bg-[#FFF7F5] px-4 text-sm text-[#64748B]"
              />
            </div>

            <div>
              <label
                htmlFor="donor-email"
                className="mb-2 block text-sm font-semibold text-[#1F2937]"
              >
                Donor Email
              </label>

              <input
                id="donor-email"
                type="email"
                value={user?.email || ""}
                readOnly
                className="min-h-12 w-full rounded-[5px] border border-[#EADAD7] bg-[#FFF7F5] px-4 text-sm text-[#64748B]"
              />
            </div>
          </div>

          <div className="mt-5 rounded-[6px] border border-[#F1CBC7] bg-[#FFF7F5] p-4">
            <p className="text-xs leading-6 text-[#64748B]">
              Confirming will assign you as the donor
              and change this request status to{" "}
              <span className="font-bold text-[#B91C1C]">
                In Progress
              </span>
              .
            </p>
          </div>

          {donationError && (
            <div
              role="alert"
              className="mt-4 rounded-[5px] border border-red-200 bg-red-50 p-4 text-sm leading-6 text-[#B91C1C]"
            >
              {donationError}
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={closeDonationDialog}
              disabled={isSubmitting}
              className="min-h-12 rounded-[5px] border border-[#EADAD7] bg-white px-4 text-sm font-bold text-[#1F2937] hover:bg-[#FFF7F5] disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() =>
                void handleConfirmDonation()
              }
              disabled={
                isSubmitting || !canDonate
              }
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-4 text-sm font-bold text-white hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" />
                  Confirming...
                </>
              ) : (
                "Confirm Donation"
              )}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

export default function DonationRequestDetailsPage(
  props: PageProps
) {
  return (
    <main className="min-w-0 flex-1 bg-[#FFF7F5] py-14 md:py-20">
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
            <span className="text-[#B91C1C]">
              Details.
            </span>
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#64748B] sm:text-base">
            Every donation starts with someone
            willing to make a difference.
          </p>
        </div>

        <div className="w-full min-w-0">
          <Suspense fallback={<DetailsLoading />}>
            <DonationRequestDetails
              params={props.params}
            />
          </Suspense>
        </div>
      </div>
    </main>
  );
}