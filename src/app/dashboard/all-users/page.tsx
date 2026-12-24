
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  UserRound,
  RefreshCw,
  LoaderCircle,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { useSession } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/authenticated-api";
import ConfirmationModal from "@/components/shared/confirmation-modal";

type UserRole = "donor" | "volunteer" | "admin";
type UserStatus = "active" | "blocked";
type StatusFilter = "all" | UserStatus;
type UserAction = "block" | "unblock" | "volunteer" | "admin";

interface ManagedUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: UserRole;
  status: UserStatus;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface PendingAction {
  user: ManagedUser;
  action: UserAction;
}

const PAGE_LIMIT = 10;

const filters: { label: string; value: StatusFilter }[] = [
  { label: "All Users", value: "all" },
  { label: "Active", value: "active" },
  { label: "Blocked", value: "blocked" },
];

const actionLabels: Record<UserAction, string> = {
  block: "Block User",
  unblock: "Unblock User",
  volunteer: "Make Volunteer",
  admin: "Make Admin",
};

const actionDescriptions: Record<UserAction, string> = {
  block: "This user will lose access to protected LifeDrop activities.",
  unblock: "This user will regain access according to their assigned role.",
  volunteer: "This user will receive volunteer permissions to manage donation request statuses.",
  admin: "This user will receive administrator permissions. This role change cannot be reversed through this page.",
};

const buttonStyles =
  "inline-flex min-h-9 items-center justify-center rounded-[5px] border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

function UserAvatar({ user }: { user: ManagedUser }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F1CBC7] bg-[#FFF0EE]">
      {user.image && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.image}
          alt={`${user.name}'s avatar`}
          className="size-full object-cover"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <UserRound className="size-5 text-[#B91C1C]" />
      )}
    </div>
  );
}

export default function AllUsersPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const currentUser = session?.user;
  const currentUserId = currentUser?.id;

  const isAuthenticated = Boolean(
    session?.session && currentUser
  );

  const canManageUsers =
    !isPending &&
    isAuthenticated &&
    currentUser?.role === "admin" &&
    currentUser?.status === "active";

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [confirmation, setConfirmation] =
    useState<PendingAction | null>(null);

  const [confirmationError, setConfirmationError] =
    useState("");

  const [isUpdating, setIsUpdating] = useState(false);

  const controllerRef = useRef<AbortController | null>(null);
  const mutationLock = useRef(false);

  useEffect(() => {
    if (!isPending && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isPending, isAuthenticated, router]);

  const loadUsers = useCallback(async () => {
    if (!canManageUsers || !currentUserId) return;

    controllerRef.current?.abort();

    const controller = new AbortController();
    controllerRef.current = controller;

    setIsLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_LIMIT),
      });

      if (filter !== "all") {
        params.set("status", filter);
      }

      const response = await authenticatedFetch(
        `/api/users?${params.toString()}`,
        { signal: controller.signal }
      );

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.message || "Unable to load users."
        );
      }

      if (
        !Array.isArray(result.data) ||
        !result.pagination ||
        !Number.isSafeInteger(result.pagination.total) ||
        !Number.isSafeInteger(result.pagination.totalPages)
      ) {
        throw new Error("Invalid users response.");
      }

      if (controller.signal.aborted) return;

      const lastPage = Math.max(
        1,
        result.pagination.totalPages
      );

      if (page > lastPage) {
        setPage(lastPage);
        return;
      }

      setUsers(result.data);
      setPagination(result.pagination);
    } catch (caughtError) {
      if (controller.signal.aborted) return;

      setUsers([]);
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to load users."
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [canManageUsers, currentUserId, filter, page]);

  useEffect(() => {
    if (!canManageUsers) {
      controllerRef.current?.abort();
      setUsers([]);
      setConfirmation(null);
      return;
    }

    void loadUsers();

    return () => {
      controllerRef.current?.abort();
    };
  }, [canManageUsers, loadUsers]);

  function isActionAllowed(
    user: ManagedUser,
    action: UserAction
  ) {
    if (
      !canManageUsers ||
      user.id === currentUserId ||
      user.role === "admin" ||
      !/^[a-f\d]{24}$/i.test(user.id)
    ) {
      return false;
    }

    switch (action) {
      case "block":
        return user.status === "active";

      case "unblock":
        return user.status === "blocked";

      case "volunteer":
        return user.status === "active" &&
          user.role === "donor";

      case "admin":
        return user.status === "active" &&
          (user.role === "donor" ||
            user.role === "volunteer");
    }
  }

  function openConfirmation(
    user: ManagedUser,
    action: UserAction
  ) {
    if (
      mutationLock.current ||
      !isActionAllowed(user, action)
    ) {
      return;
    }

    setConfirmationError("");
    setConfirmation({ user, action });
  }

  function closeConfirmation() {
    if (mutationLock.current) return;

    setConfirmation(null);
    setConfirmationError("");
  }

  async function confirmAction() {
    if (
      !confirmation ||
      mutationLock.current ||
      !isActionAllowed(
        confirmation.user,
        confirmation.action
      )
    ) {
      return;
    }

    const { user, action } = confirmation;

    const isStatusAction =
      action === "block" || action === "unblock";

    const endpoint = isStatusAction
      ? `/api/users/${user.id}/status`
      : `/api/users/${user.id}/role`;

    const body = isStatusAction
      ? {
          status:
            action === "block" ? "blocked" : "active",
        }
      : { role: action };

    mutationLock.current = true;

    setIsUpdating(true);
    setConfirmationError("");
    setSuccessMessage("");

    try {
      const response = await authenticatedFetch(endpoint, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.message || "Unable to update this user."
        );
      }

      setSuccessMessage(
        result.message || "User updated successfully."
      );

      setConfirmation(null);
      await loadUsers();
    } catch (caughtError) {
      setConfirmationError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to update this user."
      );
    } finally {
      mutationLock.current = false;
      setIsUpdating(false);
    }
  }

  if (isPending || !isAuthenticated) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
        <LoaderCircle className="size-9 animate-spin text-[#B91C1C]" />
      </main>
    );
  }

  if (!canManageUsers) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5] px-4">
        <div className="w-full max-w-md rounded-[9px] border border-[#EADAD7] bg-white p-8 text-center">
          <ShieldCheck className="mx-auto size-11 text-[#B91C1C]" />

          <h1 className="mt-5 text-xl font-extrabold text-[#1F2937]">
            Access Restricted
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#64748B]">
            Only active administrators can manage users.
          </p>

          <button
            type="button"
            onClick={() => router.replace("/dashboard")}
            className="mt-6 min-h-11 rounded-[5px] bg-[#B91C1C] px-5 text-sm font-bold text-white"
          >
            Back to Dashboard
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-w-0 flex-1 bg-[#FFF7F5] py-14 md:py-20">
      <div className="lifedrop-container min-w-0">
        {/* Page Header */}
        <div className="mb-10">
          <span className="inline-flex items-center gap-2 rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 text-xs font-bold tracking-wide text-[#B91C1C]">
            <Users className="size-4" />
            USER MANAGEMENT
          </span>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
            All Users
          </h1>

          <p className="mt-4 text-sm leading-7 text-[#64748B] sm:text-base">
            Manage LifeDrop users, account status and role permissions.
          </p>
        </div>

        {/* Filters and Refresh */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter users by status"
            className="flex flex-wrap gap-2"
          >
            {filters.map((item) => (
              <button
                key={item.value}
                type="button"
                disabled={isUpdating}
                aria-pressed={filter === item.value}
                onClick={() => {
                  setFilter(item.value);
                  setPage(1);
                  setSuccessMessage("");
                }}
                className={`min-h-10 rounded-[5px] border px-4 text-xs font-bold transition-colors ${
                  filter === item.value
                    ? "border-[#B91C1C] bg-[#B91C1C] text-white"
                    : "border-[#EADAD7] bg-white text-[#64748B] hover:bg-[#FFF0EE]"
                } disabled:opacity-50`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={isLoading || isUpdating}
            onClick={() => {
              setSuccessMessage("");
              void loadUsers();
            }}
            className={`${buttonStyles} self-start border-[#EADAD7] bg-white text-[#1F2937] hover:bg-[#FFF0EE]`}
          >
            <RefreshCw
              className={`mr-2 size-4 ${
                isLoading ? "animate-spin" : ""
              }`}
            />
            Refresh
          </button>
        </div>

        {successMessage && (
          <div
            role="status"
            className="mb-5 rounded-[6px] border border-[#D4E9DD] bg-[#EFF8F2] px-5 py-4 text-sm font-semibold text-[#237347]"
          >
            {successMessage}
          </div>
        )}

        {isLoading ? (
          <div
            role="status"
            className="rounded-[9px] border border-[#EADAD7] bg-white px-6 py-16 text-center"
          >
            <LoaderCircle className="mx-auto size-9 animate-spin text-[#B91C1C]" />
            <p className="mt-4 text-sm text-[#64748B]">
              Loading users...
            </p>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-[9px] border border-[#F1CBC7] bg-white p-8 text-center"
          >
            <p className="text-sm text-[#B91C1C]">
              {error}
            </p>

            <button
              type="button"
              onClick={() => void loadUsers()}
              className="mt-5 min-h-11 rounded-[5px] bg-[#B91C1C] px-5 text-sm font-bold text-white"
            >
              Try Again
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className="rounded-[9px] border border-[#EADAD7] bg-white px-6 py-16 text-center">
            <Users className="mx-auto size-10 text-[#B91C1C]" />

            <h2 className="mt-4 text-lg font-bold text-[#1F2937]">
              No Users Found
            </h2>

            <p className="mt-2 text-sm text-[#64748B]">
              No users match the selected status filter.
            </p>
          </div>
        ) : (
          <>
            {/* Users Table */}
            <div
              role="region"
              aria-label="All users table"
              tabIndex={0}
              className="w-full min-w-0 overflow-x-auto rounded-[9px] border border-[#EADAD7] bg-white"
            >
              <table className="w-full min-w-[900px] text-left">
                <thead className="border-b border-[#EADAD7] bg-[#FFF7F5]">
                  <tr className="text-xs font-bold text-[#64748B]">
                    <th scope="col" className="px-5 py-4">
                      User
                    </th>
                    <th scope="col" className="px-5 py-4">
                      Blood Group
                    </th>
                    <th scope="col" className="px-5 py-4">
                      Location
                    </th>
                    <th scope="col" className="px-5 py-4">
                      Role
                    </th>
                    <th scope="col" className="px-5 py-4">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-4">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0E5E2]">
                  {users.map((user) => {
                    const isProtected =
                      user.role === "admin" ||
                      user.id === currentUserId;

                    return (
                      <tr
                        key={user.id}
                        className="transition-colors hover:bg-[#FFFBFA]"
                      >
                        <td className="px-5 py-5">
                          <div className="flex items-center gap-3">
                            <UserAvatar
                              key={`${user.id}:${user.image}`}
                              user={user}
                            />

                            <div>
                              <p className="text-sm font-bold text-[#1F2937]">
                                {user.name}
                                {user.id === currentUserId && (
                                  <span className="ml-2 text-xs font-medium text-[#64748B]">
                                    (You)
                                  </span>
                                )}
                              </p>

                              <p className="mt-1 break-all text-xs text-[#64748B]">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-5">
                          <span className="rounded-[5px] bg-[#FFF0EE] px-3 py-1.5 text-xs font-bold text-[#B91C1C]">
                            {user.bloodGroup || "N/A"}
                          </span>
                        </td>

                        <td className="px-5 py-5 text-xs leading-6 text-[#64748B]">
                          {[user.upazila, user.district]
                            .filter(Boolean)
                            .join(", ") || "N/A"}
                        </td>

                        <td className="px-5 py-5">
                          <span className={`rounded-[5px] px-3 py-1.5 text-xs font-bold capitalize ${
                            user.role === "admin"
                              ? "bg-[#F3E8FF] text-[#7E22CE]"
                              : user.role === "volunteer"
                                ? "bg-[#EFF6FF] text-[#1D4ED8]"
                                : "bg-[#F1F5F9] text-[#475569]"
                          }`}>
                            {user.role}
                          </span>
                        </td>

                        <td className="px-5 py-5">
                          <span className={`rounded-[5px] px-3 py-1.5 text-xs font-bold capitalize ${
                            user.status === "active"
                              ? "bg-[#EFF8F2] text-[#237347]"
                              : "bg-[#FFF0EE] text-[#B91C1C]"
                          }`}>
                            {user.status}
                          </span>
                        </td>

                        <td className="px-5 py-5">
                          {isProtected ? (
                            <span className="inline-flex items-center gap-2 whitespace-nowrap text-xs text-[#64748B]">
                              <ShieldCheck className="size-4" />
                              Protected
                            </span>
                          ) : (
                            <div className="flex max-w-[280px] flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() =>
                                  openConfirmation(
                                    user,
                                    user.status === "active"
                                      ? "block"
                                      : "unblock"
                                  )
                                }
                                className={`${buttonStyles} ${
                                  user.status === "active"
                                    ? "border-[#F1CBC7] bg-[#FFF0EE] text-[#B91C1C] hover:bg-[#FEE2E2]"
                                    : "border-[#D4E9DD] bg-[#EFF8F2] text-[#237347] hover:bg-[#DCFCE7]"
                                }`}
                              >
                                {user.status === "active"
                                  ? "Block"
                                  : "Unblock"}
                              </button>

                              {isActionAllowed(
                                user,
                                "volunteer"
                              ) && (
                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() =>
                                    openConfirmation(
                                      user,
                                      "volunteer"
                                    )
                                  }
                                  className={`${buttonStyles} border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]`}
                                >
                                  Make Volunteer
                                </button>
                              )}

                              {isActionAllowed(
                                user,
                                "admin"
                              ) && (
                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() =>
                                    openConfirmation(
                                      user,
                                      "admin"
                                    )
                                  }
                                  className={`${buttonStyles} border-[#E9D5FF] bg-[#F3E8FF] text-[#7E22CE] hover:bg-[#E9D5FF]`}
                                >
                                  Make Admin
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-6 text-[#64748B]">
                Showing{" "}
                {(pagination.page - 1) * pagination.limit + 1}
                {" "}–{" "}
                {Math.min(
                  pagination.page * pagination.limit,
                  pagination.total
                )}
                {" "}of {pagination.total} users
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || isUpdating}
                  onClick={() =>
                    setPage((value) => Math.max(1, value - 1))
                  }
                  className={`${buttonStyles} border-[#EADAD7] bg-white text-[#1F2937]`}
                >
                  <ChevronLeft className="size-4" />
                  Previous
                </button>

                <span className="px-2 text-xs font-bold text-[#64748B]">
                  {pagination.page} / {pagination.totalPages}
                </span>

                <button
                  type="button"
                  disabled={
                    page >= pagination.totalPages ||
                    isUpdating
                  }
                  onClick={() => setPage((value) => value + 1)}
                  className={`${buttonStyles} border-[#EADAD7] bg-white text-[#1F2937]`}
                >
                  Next
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmationModal
        isOpen={canManageUsers && confirmation !== null}
        title={
          confirmation
            ? `${actionLabels[confirmation.action]}?`
            : "Confirm Action"
        }
        description={
          confirmation
            ? `Are you sure you want to ${actionLabels[
                confirmation.action
              ].toLowerCase()} for "${confirmation.user.name}"?`
            : ""
        }
        warningMessage={
          confirmation
            ? actionDescriptions[confirmation.action]
            : undefined
        }
        confirmLabel={
          confirmation
            ? actionLabels[confirmation.action]
            : "Confirm"
        }
        cancelLabel="Go Back"
        loadingLabel="Updating..."
        variant={
          confirmation?.action === "block"
            ? "danger"
            : confirmation?.action === "unblock"
              ? "success"
              : "warning"
        }
        action={
          confirmation?.action === "block"
            ? "block"
            : confirmation?.action === "unblock"
              ? "unblock"
              : "promote"
        }
        isLoading={isUpdating}
        errorMessage={confirmationError}
        onConfirm={confirmAction}
        onCancel={closeConfirmation}
      />
    </main>
  );
}