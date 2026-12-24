"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  ArrowRight,
  HeartHandshake,
  Wallet,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  ReceiptText,
} from "lucide-react";

import { useSession } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/authenticated-api";

import GiveFundModal from "@/components/funding/give-fund-modal";

interface Funding {
  id: string;
  userName: string;
  amount: number;
  currency: "BDT";
  fundingDate: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface FundingResponse {
  success: boolean;
  message?: string;
  data?: Funding[];
  pagination?: Pagination;
}

const PAGE_LIMIT = 10;

const EMPTY_PAGINATION: Pagination = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 0,
};

const currencyFormatter = new Intl.NumberFormat(
  "en-BD",
  {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }
);

const dateFormatter = new Intl.DateTimeFormat(
  "en-GB",
  {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }
);

const primaryButton =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[6px] bg-[#B91C1C] px-6 text-sm font-bold text-white transition-colors hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-[6px] border border-[#EADAD7] bg-white px-4 text-sm font-semibold text-[#1F2937] transition-colors hover:bg-[#FFF0EE] disabled:cursor-not-allowed disabled:opacity-40";

export default function FundingPage() {
  const router = useRouter();

  const { data: session, isPending } = useSession();

  const user = session?.user;

  const isAuthenticated = Boolean(
    session?.session && user
  );

  const canAccess =
    !isPending &&
    isAuthenticated &&
    user?.status === "active";

  const userId = user?.id;

  const [fundings, setFundings] =
    useState<Funding[]>([]);

  const [pagination, setPagination] =
    useState<Pagination>(EMPTY_PAGINATION);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] = useState("");

  const [isModalOpen, setIsModalOpen] =
    useState(false);

  const controllerRef =
    useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isPending && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isPending, isAuthenticated, router]);

  const loadFundings = useCallback(
    async (page = 1) => {
      controllerRef.current?.abort();

      const controller = new AbortController();

      controllerRef.current = controller;

      setIsLoading(true);
      setError("");
      setFundings([]);

      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_LIMIT),
        });

        const response = await authenticatedFetch(
          `/api/fundings?${query.toString()}`,
          {
            method: "GET",
            signal: controller.signal,
          }
        );

        const result =
          (await response.json()) as FundingResponse;

        if (!response.ok || result.success !== true) {
          throw new Error(
            result.message ||
              "Unable to load funding history."
          );
        }

        if (
          !Array.isArray(result.data) ||
          !result.pagination ||
          !Number.isSafeInteger(result.pagination.page) ||
          !Number.isSafeInteger(result.pagination.limit) ||
          !Number.isSafeInteger(result.pagination.total) ||
          !Number.isSafeInteger(
            result.pagination.totalPages
          ) ||
          result.pagination.page < 1 ||
          result.pagination.limit < 1 ||
          result.pagination.total < 0 ||
          result.pagination.totalPages < 0 ||
          !result.data.every(
            (item) =>
              item &&
              typeof item.id === "string" &&
              typeof item.userName === "string" &&
              typeof item.amount === "number" &&
              Number.isFinite(item.amount) &&
              item.amount > 0 &&
              item.currency === "BDT" &&
              typeof item.fundingDate === "string" &&
              Number.isFinite(
                Date.parse(item.fundingDate)
              )
          )
        ) {
          throw new Error(
            "Invalid funding history response."
          );
        }

        if (controller.signal.aborted) {
          return;
        }

        if (
          result.pagination.totalPages > 0 &&
          page > result.pagination.totalPages
        ) {
          void loadFundings(
            result.pagination.totalPages
          );
          return;
        }

        setFundings(result.data);
        setPagination(result.pagination);
      } catch (caughtError) {
        if (controller.signal.aborted) {
          return;
        }

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Something went wrong. Please try again."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!canAccess) {
      return;
    }

    void loadFundings(1);

    return () => {
      controllerRef.current?.abort();
    };
  }, [canAccess, userId, loadFundings]);

  if (isPending || !isAuthenticated) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
        <div role="status" className="text-center">
          <LoaderCircle className="mx-auto size-9 animate-spin text-[#B91C1C]" />

          <p className="mt-4 text-sm text-[#64748B]">
            {isPending
              ? "Verifying your account..."
              : "Redirecting to login..."}
          </p>
        </div>
      </main>
    );
  }

  if (!canAccess || !user) {
    return (
      <main className="lifedrop-container flex-1 py-16">
        <div className="rounded-[8px] border border-[#EADAD7] bg-white p-10 text-center">
          <AlertCircle className="mx-auto size-10 text-[#B91C1C]" />

          <h1 className="mt-5 text-2xl font-bold">
            Access Restricted
          </h1>

          <p className="mt-3 text-sm text-[#64748B]">
            An active LifeDrop account is required
            to access funding.
          </p>

          <Link
            href="/"
            className={`${primaryButton} mt-6`}
          >
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col bg-[#FFF7F5]">

      {/* Page Header */}

      <section className="border-b border-[#EADAD7] bg-white">
        <div className="lifedrop-container py-10 md:py-14">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#64748B] hover:text-[#B91C1C]"
          >
            <ArrowLeft className="size-4" />
            Back to Home
          </Link>

          <div className="mt-7 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-2 rounded-[5px] border border-[#F1CBC7] bg-[#FFF0EE] px-3 py-2 text-xs font-bold tracking-wide text-[#B91C1C]">
                <HeartHandshake className="size-4" />
                SUPPORT LIFEDROP
              </span>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl lg:text-5xl">
                Funding & Contributions
              </h1>

              <p className="mt-4 max-w-2xl text-sm leading-7 text-[#606875] sm:text-base">
                Help LifeDrop continue its mission
                of connecting blood donors with
                people in need. Every contribution
                makes a difference.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className={`${primaryButton} shrink-0 self-start sm:self-end`}
            >
              <HeartHandshake className="size-5" />
              Give Fund
            </button>
          </div>
        </div>
      </section>

      <section className="lifedrop-container flex-1 py-10 md:py-14">

        {/* Payment Information */}

        <div className="mb-8 flex flex-col gap-4 rounded-[8px] border border-[#EADAD7] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-[7px] bg-[#FFF0EE]">
            <ShieldCheck className="size-6 text-[#B91C1C]" />
          </div>

          <div>
            <h2 className="text-base font-bold text-[#1F2937]">
              Safe and Transparent Contributions
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#64748B]">
              Payments are processed through SSLCommerz.
              Only successfully verified contributions
              appear in the funding history.
            </p>
          </div>
        </div>

        {/* Funding History */}

        <div
          aria-busy={isLoading}
          className="overflow-hidden rounded-[8px] border border-[#EADAD7] bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EADAD7] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
                <Wallet className="size-5 text-[#B91C1C]" />
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-[#1F2937]">
                  Funding History
                </h2>

                <p className="mt-1 text-xs text-[#64748B]">
                  {!isLoading && !error
                    ? `${pagination.total} verified contributions`
                    : "Community contributions"}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={() =>
                void loadFundings(pagination.page)
              }
              className={secondaryButton}
            >
              <RefreshCw
                className={`size-4 ${
                  isLoading ? "animate-spin" : ""
                }`}
              />
              Refresh
            </button>
          </div>

          {/* Loading */}

          {isLoading ? (
            <div
              role="status"
              className="px-6 py-16 text-center"
            >
              <LoaderCircle className="mx-auto size-8 animate-spin text-[#B91C1C]" />

              <p className="mt-4 text-sm text-[#64748B]">
                Loading funding history...
              </p>
            </div>
          ) : error ? (

            /* Error */

            <div
              role="alert"
              className="px-6 py-14 text-center"
            >
              <AlertCircle className="mx-auto size-10 text-[#B91C1C]" />

              <h3 className="mt-4 text-lg font-bold">
                Unable to Load Funding History
              </h3>

              <p className="mt-3 text-sm text-[#64748B]">
                {error}
              </p>

              <button
                type="button"
                onClick={() =>
                  void loadFundings(pagination.page)
                }
                className={`${primaryButton} mt-6`}
              >
                <RefreshCw className="size-4" />
                Try Again
              </button>
            </div>
          ) : fundings.length === 0 ? (

            /* Empty State */

            <div className="px-6 py-16 text-center">
              <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#FFF0EE]">
                <ReceiptText className="size-7 text-[#B91C1C]" />
              </div>

              <h3 className="mt-5 text-xl font-bold">
                No Contributions Yet
              </h3>

              <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#64748B]">
                Be the first to support the
                LifeDrop community with a
                financial contribution.
              </p>

              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className={`${primaryButton} mt-6`}
              >
                <HeartHandshake className="size-4" />
                Give Fund
              </button>
            </div>
          ) : (
            <>
              {/* Funding Table */}

              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left">
                  <thead className="bg-[#FFF7F5]">
                    <tr className="border-b border-[#EADAD7]">
                      <th
                        scope="col"
                        className="px-5 py-4 text-xs font-bold text-[#64748B] sm:px-6"
                      >
                        Contributor Name
                      </th>

                      <th
                        scope="col"
                        className="px-5 py-4 text-xs font-bold text-[#64748B]"
                      >
                        Amount
                      </th>

                      <th
                        scope="col"
                        className="px-5 py-4 text-xs font-bold text-[#64748B]"
                      >
                        Funding Date
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {fundings.map((funding) => (
                      <tr
                        key={funding.id}
                        className="border-b border-[#F0E5E2] last:border-b-0 hover:bg-[#FFFBFA]"
                      >
                        <td className="px-5 py-5 sm:px-6">
                          <div className="flex items-center gap-3">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#FFF0EE]">
                              <HeartHandshake className="size-4 text-[#B91C1C]" />
                            </span>

                            <span className="break-words text-sm font-semibold text-[#1F2937]">
                              {funding.userName}
                            </span>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-5 py-5 text-sm font-bold text-[#237347]">
                          {currencyFormatter.format(
                            funding.amount
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-5 text-sm text-[#64748B]">
                          {dateFormatter.format(
                            new Date(funding.fundingDate)
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EADAD7] p-5 sm:p-6">
                <p className="text-xs text-[#64748B]">
                  Showing{" "}
                  {(pagination.page - 1) *
                    pagination.limit + 1}
                  {"–"}
                  {Math.min(
                    pagination.page * pagination.limit,
                    pagination.total
                  )}{" "}
                  of {pagination.total} contributions
                </p>

                {pagination.totalPages > 1 && (
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={pagination.page <= 1}
                      onClick={() =>
                        void loadFundings(
                          pagination.page - 1
                        )
                      }
                      className={secondaryButton}
                    >
                      <ArrowLeft className="size-4" />
                      Previous
                    </button>

                    <span className="text-xs font-semibold text-[#64748B]">
                      {pagination.page} /{" "}
                      {pagination.totalPages}
                    </span>

                    <button
                      type="button"
                      disabled={
                        pagination.page >=
                        pagination.totalPages
                      }
                      onClick={() =>
                        void loadFundings(
                          pagination.page + 1
                        )
                      }
                      className={secondaryButton}
                    >
                      Next
                      <ArrowRight className="size-4" />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      <GiveFundModal
        key={user.id}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        userName={user.name}
        userEmail={user.email}
      />
    </main>
  );
}