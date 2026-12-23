"use client";

import {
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

import ConfirmationModal from "@/components/shared/confirmation-modal";
import DashboardStatistics from "@/components/dashboard/dashboard-statistics";

import DonationRequestsTable, {
  type DonationRequest,
  type DonationRequestsResponse,
  type FinalDonationStatus,
} from "@/components/dashboard/donation-requests-table";

import {
  ArrowRight,
  ClipboardList,
  Droplets,
  LayoutDashboard,
  LoaderCircle,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from "lucide-react";

type UserRole = "donor" | "volunteer" | "admin";

type PendingConfirmation = {
  request: DonationRequest;
  action: "delete" | FinalDonationStatus;
};

const RECENT_REQUEST_LIMIT = 3;

function getDashboardTitle(role: UserRole): string {
  switch (role) {
    case "admin":
      return "Admin Dashboard";

    case "volunteer":
      return "Volunteer Dashboard";

    default:
      return "Donor Dashboard";
  }
}

function isValidRequestId(id: string): boolean {
  return /^[a-f\d]{24}$/i.test(id);
}

const cardStyles =
  "flex flex-col rounded-[9px] border border-[#EADAD7] bg-white p-6 shadow-[0_8px_30px_rgba(31,41,55,0.03)]";

const iconBoxStyles =
  "flex size-11 items-center justify-center rounded-[6px] bg-[#FFF0EE]";

const cardTitleStyles =
  "mt-5 text-lg font-bold text-[#1F2937]";

const cardDescriptionStyles =
  "mt-2 text-sm leading-7 text-[#64748B]";

const primaryLinkStyles =
  "mt-6 inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-[5px] bg-[#B91C1C] px-5 text-sm font-bold text-white transition-colors hover:bg-[#991B1B]";

export default function DashboardPage() {
  const router = useRouter();

  const {
    data: session,
    isPending,
  } = useSession();

  const user = session?.user;

  const role: UserRole =
    user?.role === "admin"
      ? "admin"
      : user?.role === "volunteer"
        ? "volunteer"
        : "donor";

  const accountStatus = user?.status;

  const isAuthenticated = Boolean(
    session?.session && user
  );

  const canManageOwnRequests =
    !isPending &&
    isAuthenticated &&
    user?.role === "donor" &&
    accountStatus === "active";

  const userId = user?.id;

  const [recentRequests, setRecentRequests] =
    useState<DonationRequest[]>([]);

  const [isLoadingRequests, setIsLoadingRequests] =
    useState(true);

  const [requestError, setRequestError] =
    useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

  const [busyRequestId, setBusyRequestId] =
    useState<string | null>(null);

  const [confirmation, setConfirmation] =
    useState<PendingConfirmation | null>(null);

  const [confirmationError, setConfirmationError] =
    useState("");

  const mutationLock = useRef(false);

  const requestController =
    useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isPending && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isPending, isAuthenticated, router]);

  const loadRecentRequests = useCallback(async () => {
    if (!canManageOwnRequests || !userId) {
      return;
    }

    requestController.current?.abort();

    const controller = new AbortController();

    requestController.current = controller;

    setIsLoadingRequests(true);
    setRequestError("");

    try {
      const response = await authenticatedFetch(
        `/api/donation-requests/my?page=1&limit=${RECENT_REQUEST_LIMIT}`,
        {
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        let message =
          "Unable to load your recent donation requests.";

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

      if (!controller.signal.aborted) {
        setRecentRequests(
          result.data.slice(0, RECENT_REQUEST_LIMIT)
        );
      }
    } catch (caughtError) {
      if (controller.signal.aborted) {
        return;
      }

      setRecentRequests([]);

      setRequestError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong. Please try again."
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingRequests(false);
      }
    }
  }, [canManageOwnRequests, userId]);

  useEffect(() => {
    if (!canManageOwnRequests) {
      requestController.current?.abort();

      setRecentRequests([]);
      setIsLoadingRequests(false);
      setRequestError("");
      setSuccessMessage("");
      setConfirmation(null);
      setConfirmationError("");

      return;
    }

    void loadRecentRequests();

    return () => {
      requestController.current?.abort();
    };
  }, [
    canManageOwnRequests,
    userId,
    loadRecentRequests,
  ]);

  async function handleDelete(
    request: DonationRequest
  ) {
    if (
      !canManageOwnRequests ||
      mutationLock.current ||
      request.status !== "pending" ||
      !isValidRequestId(request._id)
    ) {
      return;
    }

    mutationLock.current = true;

    setBusyRequestId(request._id);
    setConfirmationError("");
    setRequestError("");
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
            "This request is no longer available for deletion. Please refresh.";
        }

        throw new ApiRequestError(
          message,
          response.status
        );
      }

      setSuccessMessage(
        "Donation request deleted successfully."
      );

      setConfirmation(null);
      await loadRecentRequests();
    } catch (caughtError) {
      setConfirmationError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to delete this request."
      );
    } finally {
      mutationLock.current = false;
      setBusyRequestId(null);
    }
  }

  async function handleStatusChange(
    request: DonationRequest,
    status: FinalDonationStatus
  ) {
    if (
      !canManageOwnRequests ||
      mutationLock.current ||
      request.status !== "inprogress" ||
      !isValidRequestId(request._id) ||
      (status !== "done" && status !== "canceled")
    ) {
      return;
    }

    mutationLock.current = true;

    setBusyRequestId(request._id);
    setConfirmationError("");
    setRequestError("");
    setSuccessMessage("");

    try {
      const response = await authenticatedFetch(
        `/api/donation-requests/${request._id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      const result = await response.json().catch(
        () => null
      );

      if (!response.ok || !result?.success) {
        let message =
          result?.message ||
          "Unable to update the donation status.";

        if (response.status === 401) {
          message =
            "Your session has expired. Please sign in again.";
        } else if (response.status === 403) {
          message =
            "You do not have permission to update this request.";
        } else if (response.status === 404) {
          message =
            "This donation request no longer exists.";
        } else if (response.status === 409) {
          message =
            "The request status has already changed. Please refresh.";
        }

        throw new ApiRequestError(
          message,
          response.status
        );
      }

      setSuccessMessage(
        status === "done"
          ? "Donation request marked as completed."
          : "Donation request canceled successfully."
      );

      setConfirmation(null);
      await loadRecentRequests();
    } catch (caughtError) {
      setConfirmationError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to update the donation status."
      );
    } finally {
      mutationLock.current = false;
      setBusyRequestId(null);
    }
  }

  function openConfirmation(
    request: DonationRequest,
    action: PendingConfirmation["action"]
  ) {
    if (
      !canManageOwnRequests ||
      mutationLock.current ||
      !isValidRequestId(request._id) ||
      (action === "delete"
        ? request.status !== "pending"
        : request.status !== "inprogress")
    ) {
      return;
    }

    setConfirmationError("");
    setConfirmation({ request, action });
  }

  function closeConfirmation() {
    if (mutationLock.current) return;
    setConfirmation(null);
    setConfirmationError("");
  }

  async function confirmAction() {
    if (!confirmation || mutationLock.current) return;

    if (confirmation.action === "delete") {
      await handleDelete(confirmation.request);
    } else {
      await handleStatusChange(
        confirmation.request,
        confirmation.action
      );
    }
  }

  if (isPending) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
        <div className="flex flex-col items-center gap-4">
          <LoaderCircle className="size-9 animate-spin text-[#B91C1C]" />

          <p className="text-sm text-[#64748B]">
            Verifying your account...
          </p>
        </div>
      </main>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
        <p className="text-sm text-[#64748B]">
          Redirecting to login...
        </p>
      </main>
    );
  }

  if (accountStatus === "blocked") {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5] px-4">
        <div className="w-full max-w-md rounded-[10px] border border-[#EADAD7] bg-white p-8 text-center">
          <ShieldCheck className="mx-auto size-11 text-[#B91C1C]" />

          <h1 className="mt-5 text-xl font-extrabold text-[#1F2937]">
            Account Restricted
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#64748B]">
            Your account is currently blocked.
            Please contact an administrator for assistance.
          </p>
        </div>
      </main>
    );
  }

  const showRecentRequests =
    canManageOwnRequests &&
    (
      isLoadingRequests ||
      recentRequests.length > 0 ||
      Boolean(requestError) ||
      Boolean(successMessage)
    );

  return (
    <main className="flex min-w-0 flex-1 bg-[#FFF7F5] py-14 md:py-20">
      <div className="lifedrop-container min-w-0">

        {/* Dashboard Header */}
        <div className="mb-10">
          <span className="inline-flex items-center gap-2 rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 text-xs font-bold tracking-wide text-[#B91C1C]">
            <LayoutDashboard className="size-4" />
            MY WORKSPACE
          </span>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
            {getDashboardTitle(role)}
          </h1>

          <p className="mt-4 text-sm leading-7 text-[#64748B] sm:text-base">
            Welcome back,{" "}
            <span className="font-semibold text-[#1F2937]">
              {user.name}
            </span>
            . Manage your LifeDrop activities from here.
          </p>
        </div>

        {/* Admin and Volunteer Statistics */}
        {accountStatus === "active" &&
          (role === "admin" || role === "volunteer") && (
            <DashboardStatistics
              key={`${user.id}:${role}`}
              role={role}
            />
          )}

        {/* Donor Quick Actions */}
        {role === "donor" && (
          <section
            aria-labelledby="donor-actions-title"
            className="mb-10"
          >
            <div className="mb-5">
              <h2
                id="donor-actions-title"
                className="text-xl font-extrabold text-[#1F2937]"
              >
                Quick Actions
              </h2>

              <p className="mt-2 text-sm text-[#64748B]">
                Manage your blood donation requests
                in one place.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">

              {/* My Requests */}
              <article className={cardStyles}>
                <div className={iconBoxStyles}>
                  <ClipboardList className="size-5 text-[#B91C1C]" />
                </div>

                <h3 className={cardTitleStyles}>
                  My Donation Requests
                </h3>

                <p className={`${cardDescriptionStyles} flex-1`}>
                  View your submitted blood donation
                  requests, check their details and
                  track their current status.
                </p>

                <Link
                  href="/dashboard/my-donation-requests"
                  className={primaryLinkStyles}
                >
                  View My Requests
                  <ArrowRight className="size-4" />
                </Link>
              </article>

              {/* Create Request */}
              <article className={cardStyles}>
                <div className={iconBoxStyles}>
                  <PlusCircle className="size-5 text-[#B91C1C]" />
                </div>

                <h3 className={cardTitleStyles}>
                  Create Donation Request
                </h3>

                <p className={`${cardDescriptionStyles} flex-1`}>
                  Submit a new blood donation request
                  with recipient, hospital, location
                  and donation schedule information.
                </p>

                <Link
                  href="/dashboard/create-donation-request"
                  className={primaryLinkStyles}
                >
                  Create New Request
                  <ArrowRight className="size-4" />
                </Link>
              </article>
            </div>
          </section>
        )}

        {/* Recent Donation Requests */}
        {showRecentRequests && (
          <section
            aria-labelledby="recent-requests-title"
            className="mb-10 min-w-0"
          >
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2
                  id="recent-requests-title"
                  className="text-xl font-extrabold text-[#1F2937]"
                >
                  Recent Donation Requests
                </h2>

                <p className="mt-2 text-sm leading-6 text-[#64748B]">
                  View and manage your latest
                  blood donation requests.
                </p>
              </div>

              <button
                type="button"
                disabled={
                  isLoadingRequests ||
                  busyRequestId !== null
                }
                onClick={() => {
                  setSuccessMessage("");
                  void loadRecentRequests();
                }}
                className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-[5px] border border-[#EADAD7] bg-white px-4 text-xs font-semibold text-[#1F2937] transition-colors hover:bg-[#FFF0EE] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  className={`size-4 ${
                    isLoadingRequests
                      ? "animate-spin"
                      : ""
                  }`}
                />
                Refresh
              </button>
            </div>

            {/* Error Message */}
            {requestError && (
              <div
                role="alert"
                className="mb-5 rounded-[6px] border border-[#F1CBC7] bg-white px-5 py-4 text-sm text-[#B91C1C]"
              >
                {requestError}
              </div>
            )}

            {/* Success Message */}
            {successMessage && !requestError && (
              <div
                role="status"
                className="mb-5 rounded-[6px] border border-[#D4E9DD] bg-[#EFF8F2] px-5 py-4 text-sm font-semibold text-[#237347]"
              >
                {successMessage}
              </div>
            )}

            {/* Loading State */}
            {isLoadingRequests ? (
              <div className="rounded-[9px] border border-[#EADAD7] bg-white px-6 py-12 text-center">
                <LoaderCircle className="mx-auto size-8 animate-spin text-[#B91C1C]" />

                <p className="mt-4 text-sm text-[#64748B]">
                  Loading recent donation requests...
                </p>
              </div>
            ) : recentRequests.length > 0 ? (
              <>
                <DonationRequestsTable
                  requests={recentRequests}
                  busyRequestId={busyRequestId}
                  onDelete={(request) =>
                    openConfirmation(request, "delete")
                  }
                  onStatusChange={openConfirmation}
                  allowEdit
                  allowDelete
                  allowStatusChange
                />

                <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-[#64748B]">
                    Showing your latest{" "}
                    {recentRequests.length}{" "}
                    {recentRequests.length === 1
                      ? "request"
                      : "requests"}
                    .
                  </p>

                  <Link
                    href="/dashboard/my-donation-requests"
                    className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-[5px] bg-[#B91C1C] px-5 text-sm font-bold text-white transition-colors hover:bg-[#991B1B]"
                  >
                    View All My Requests
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
              </>
            ) : requestError ? (
              <div className="rounded-[9px] border border-[#EADAD7] bg-white px-6 py-10 text-center">
                <ClipboardList className="mx-auto size-9 text-[#B91C1C]" />

                <h3 className="mt-4 text-base font-bold text-[#1F2937]">
                  Unable to Load Requests
                </h3>

                <button
                  type="button"
                  onClick={() => void loadRecentRequests()}
                  className="mt-5 min-h-11 rounded-[5px] bg-[#B91C1C] px-5 text-sm font-semibold text-white"
                >
                  Try Again
                </button>
              </div>
            ) : null}
          </section>
        )}

        {/* General Dashboard Cards */}
        <section aria-labelledby="account-overview-title">
          <h2
            id="account-overview-title"
            className="mb-5 text-xl font-extrabold text-[#1F2937]"
          >
            Account Overview
          </h2>

          <div className="grid gap-5 lg:grid-cols-3">

            {/* Profile */}
            <article className={cardStyles}>
              <div className={iconBoxStyles}>
                <UserRound className="size-5 text-[#B91C1C]" />
              </div>

              <h3 className={cardTitleStyles}>
                My Profile
              </h3>

              <p className={cardDescriptionStyles}>
                View and update your account information
                and membership details.
              </p>

              <div className="mt-5 space-y-2 border-t border-[#F0E5E2] pt-4">
                <p className="break-words text-sm text-[#64748B]">
                  <span className="font-semibold text-[#1F2937]">
                    Email:
                  </span>{" "}
                  {user.email}
                </p>

                <p className="text-sm text-[#64748B]">
                  <span className="font-semibold text-[#1F2937]">
                    Role:
                  </span>{" "}
                  <span className="capitalize">
                    {role}
                  </span>
                </p>
              </div>

              <Link
                href="/dashboard/profile"
                className={primaryLinkStyles}
              >
                View / Edit Profile
                <ArrowRight className="size-4" />
              </Link>
            </article>

            {/* Browse Requests */}
            <article className={cardStyles}>
              <div className={iconBoxStyles}>
                <Droplets className="size-5 text-[#B91C1C]" />
              </div>

              <h3 className={cardTitleStyles}>
                Donation Requests
              </h3>

              <p className={`${cardDescriptionStyles} flex-1`}>
                Explore public blood donation requests
                from people who need support.
              </p>

              <Link
                href="/donation-requests"
                className={primaryLinkStyles}
              >
                Browse Requests
                <ArrowRight className="size-4" />
              </Link>
            </article>

            {/* Account Status */}
            <article className={cardStyles}>
              <div className={iconBoxStyles}>
                <ShieldCheck className="size-5 text-[#B91C1C]" />
              </div>

              <h3 className={cardTitleStyles}>
                Account Status
              </h3>

              <p className={cardDescriptionStyles}>
                Your current account permissions
                and membership status.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                <span className="rounded-[5px] border border-[#D4E9DD] bg-[#EFF8F2] px-3 py-2 text-xs font-bold capitalize text-[#237347]">
                  {accountStatus || "active"}
                </span>

                <span className="rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-3 py-2 text-xs font-bold capitalize text-[#B91C1C]">
                  {role}
                </span>
              </div>
            </article>
          </div>
        </section>
      </div>
      <ConfirmationModal
        isOpen={canManageOwnRequests && confirmation !== null}
        title={
          confirmation?.action === "delete"
            ? "Delete Donation Request?"
            : confirmation?.action === "done"
              ? "Complete Donation?"
              : "Cancel Donation?"
        }
        description={
          confirmation?.action === "delete"
            ? `Are you sure you want to delete the donation request for "${confirmation.request.recipientName}"?`
            : confirmation?.action === "done"
              ? `Mark the donation request for "${confirmation.request.recipientName}" as completed?`
              : `Cancel the donation request for "${confirmation?.request.recipientName ?? ""}"?`
        }
        warningMessage="This action cannot be undone."
        action={
          confirmation?.action === "canceled"
            ? "cancel"
            : confirmation?.action ?? "default"
        }
        variant={
          confirmation?.action === "done"
            ? "success"
            : confirmation?.action === "canceled"
              ? "warning"
              : "danger"
        }
        confirmLabel={
          confirmation?.action === "delete"
            ? "Delete Request"
            : confirmation?.action === "done"
              ? "Mark as Done"
              : "Cancel Donation"
        }
        cancelLabel="Go Back"
        isLoading={busyRequestId !== null}
        errorMessage={confirmationError}
        onConfirm={confirmAction}
        onCancel={closeConfirmation}
      />
    </main>
  );
}