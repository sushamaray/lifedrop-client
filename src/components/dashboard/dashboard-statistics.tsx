
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Users,
  Wallet,
  Droplets,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  BarChart3,
} from "lucide-react";

import {
  authenticatedFetch,
  ApiRequestError,
} from "@/lib/authenticated-api";

import DonationTrendChart, {
  type DonationTrendData,
} from "./donation-trend-chart";

interface DashboardStatisticsData {
  donationTrend?: DonationTrendData;
  donors: {
    total: number;
    active: number;
    blocked: number;
  };

  donationRequests: {
    total: number;
    pending: number;
    inprogress: number;
    done: number;
    canceled: number;
  };

  funding: {
    totalFunding: number | null;
    isAvailable: boolean;
  };
}

interface DashboardStatisticsProps {
  role: "admin" | "volunteer";
}

function isValidCount(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function isValidStatistics(
  value: unknown
): value is DashboardStatisticsData {
  if (!value || typeof value !== "object") {
    return false;
  }

  const data = value as DashboardStatisticsData;

  if (
    !data.donors ||
    !data.donationRequests ||
    !data.funding
  ) {
    return false;
  }

  const donors = data.donors;
  const requests = data.donationRequests;
  const funding = data.funding;

  return (
    isValidCount(donors.total) &&
    isValidCount(donors.active) &&
    isValidCount(donors.blocked) &&
    donors.total === donors.active + donors.blocked &&
    isValidCount(requests.total) &&
    isValidCount(requests.pending) &&
    isValidCount(requests.inprogress) &&
    isValidCount(requests.done) &&
    isValidCount(requests.canceled) &&
    requests.total ===
      requests.pending +
        requests.inprogress +
        requests.done +
        requests.canceled &&
    typeof funding.isAvailable === "boolean" &&
    (
      funding.isAvailable
        ? typeof funding.totalFunding === "number" &&
          Number.isFinite(funding.totalFunding) &&
          funding.totalFunding >= 0
        : funding.totalFunding === null
    )
  );
}

const numberFormatter = new Intl.NumberFormat("en-BD");

const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
});

const cardStyles =
  "min-w-0 rounded-[9px] border border-[#EADAD7] bg-white p-6 shadow-[0_8px_30px_rgba(31,41,55,0.03)]";

export default function DashboardStatistics({
  role,
}: DashboardStatisticsProps) {
  const [statistics, setStatistics] =
    useState<DashboardStatisticsData | null>(null);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState("");

  const requestController =
    useRef<AbortController | null>(null);

  const loadStatistics = useCallback(async () => {
    requestController.current?.abort();

    const controller = new AbortController();

    requestController.current = controller;

    setIsLoading(true);
    setError("");

    try {
      const response = await authenticatedFetch(
        "/api/dashboard/statistics",
        {
          method: "GET",
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        let message =
          "Unable to load dashboard statistics.";

        if (response.status === 401) {
          message =
            "Your session has expired. Please sign in again.";
        } else if (response.status === 403) {
          message =
            "You do not have permission to view dashboard statistics.";
        }

        throw new ApiRequestError(
          message,
          response.status
        );
      }

      const result = await response.json();

      if (
        result?.success !== true ||
        !isValidStatistics(result.data)
      ) {
        throw new Error(
          "Invalid dashboard statistics response."
        );
      }

      if (!controller.signal.aborted) {
        setStatistics(result.data);
      }
    } catch (caughtError) {
      if (controller.signal.aborted) {
        return;
      }

      setStatistics(null);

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
  }, []);

  useEffect(() => {
    void loadStatistics();

    return () => {
      requestController.current?.abort();
    };
  }, [loadStatistics]);

  const requestStatuses = statistics
    ? [
        {
          label: "Pending",
          count: statistics.donationRequests.pending,
          color: "#D97706",
          background: "#FFFBEB",
          textColor: "#92400E",
        },
        {
          label: "In Progress",
          count: statistics.donationRequests.inprogress,
          color: "#2563EB",
          background: "#EFF6FF",
          textColor: "#1D4ED8",
        },
        {
          label: "Done",
          count: statistics.donationRequests.done,
          color: "#16A34A",
          background: "#F0FDF4",
          textColor: "#15803D",
        },
        {
          label: "Canceled",
          count: statistics.donationRequests.canceled,
          color: "#DC2626",
          background: "#FEF2F2",
          textColor: "#B91C1C",
        },
      ]
    : [];

  return (
    <section
      aria-labelledby="dashboard-statistics-title"
      aria-busy={isLoading}
      className="mb-10 min-w-0"
    >
      {/* Section Header */}
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="dashboard-statistics-title"
            className="text-xl font-extrabold text-[#1F2937]"
          >
            Platform Overview
          </h2>

          <p className="mt-2 text-sm leading-6 text-[#64748B]">
            {role === "admin"
              ? "Monitor donors, funding and blood donation activities across LifeDrop."
              : "Stay updated with donor and blood donation activities across LifeDrop."}
          </p>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => void loadStatistics()}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 self-start rounded-[5px] border border-[#EADAD7] bg-white px-4 text-xs font-semibold text-[#1F2937] transition-colors hover:bg-[#FFF0EE] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            className={`size-4 ${
              isLoading ? "animate-spin" : ""
            }`}
          />

          Refresh
        </button>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div
          role="status"
          className="rounded-[9px] border border-[#EADAD7] bg-white px-6 py-16 text-center"
        >
          <LoaderCircle className="mx-auto size-9 animate-spin text-[#B91C1C]" />

          <p className="mt-4 text-sm text-[#64748B]">
            Loading dashboard statistics...
          </p>
        </div>
      ) : error ? (
        /* Error State */
        <div
          role="alert"
          className="rounded-[9px] border border-[#F1CBC7] bg-white px-6 py-12 text-center"
        >
          <AlertCircle className="mx-auto size-10 text-[#B91C1C]" />

          <h3 className="mt-4 text-lg font-bold text-[#1F2937]">
            Unable to Load Statistics
          </h3>

          <p className="mt-3 text-sm leading-7 text-[#64748B]">
            {error}
          </p>

          <button
            type="button"
            onClick={() => void loadStatistics()}
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-5 text-sm font-bold text-white transition-colors hover:bg-[#991B1B]"
          >
            <RefreshCw className="size-4" />

            Try Again
          </button>
        </div>
      ) : statistics ? (
        <>
          {/* Statistics Cards */}
          <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {/* Total Donors */}
            <article className={cardStyles}>
              <div className="flex size-12 items-center justify-center rounded-[7px] bg-[#FFF0EE]">
                <Users className="size-6 text-[#B91C1C]" />
              </div>

              <h3 className="mt-5 text-sm font-semibold text-[#64748B]">
                Total Donors
              </h3>

              <p className="mt-2 break-words text-3xl font-extrabold tracking-tight text-[#1F2937]">
                {numberFormatter.format(
                  statistics.donors.total
                )}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                <span className="rounded-[5px] border border-[#D4E9DD] bg-[#EFF8F2] px-3 py-1.5 text-xs font-semibold text-[#237347]">
                  {numberFormatter.format(
                    statistics.donors.active
                  )}{" "}
                  Active
                </span>

                <span className="rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-3 py-1.5 text-xs font-semibold text-[#B91C1C]">
                  {numberFormatter.format(
                    statistics.donors.blocked
                  )}{" "}
                  Blocked
                </span>
              </div>
            </article>

            {/* Total Funding */}
            <article className={cardStyles}>
              <div className="flex size-12 items-center justify-center rounded-[7px] bg-[#FFF0EE]">
                <Wallet className="size-6 text-[#B91C1C]" />
              </div>

              <h3 className="mt-5 text-sm font-semibold text-[#64748B]">
                Total Funding
              </h3>

              <p className="mt-2 break-words text-3xl font-extrabold tracking-tight text-[#1F2937]">
                {statistics.funding.isAvailable &&
                statistics.funding.totalFunding !== null
                  ? currencyFormatter.format(
                      statistics.funding.totalFunding
                    )
                  : "N/A"}
              </p>

              <p className="mt-5 text-xs leading-6 text-[#64748B]">
                {statistics.funding.isAvailable
                  ? "Total funding received through LifeDrop."
                  : "Funding information is not available yet."}
              </p>
            </article>

            {/* Total Donation Requests */}
            <article className={cardStyles}>
              <div className="flex size-12 items-center justify-center rounded-[7px] bg-[#FFF0EE]">
                <Droplets className="size-6 text-[#B91C1C]" />
              </div>

              <h3 className="mt-5 text-sm font-semibold text-[#64748B]">
                Total Donation Requests
              </h3>

              <p className="mt-2 break-words text-3xl font-extrabold tracking-tight text-[#1F2937]">
                {numberFormatter.format(
                  statistics.donationRequests.total
                )}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                <span className="rounded-[5px] bg-[#FFFBEB] px-3 py-1.5 text-xs font-semibold text-[#92400E]">
                  {numberFormatter.format(
                    statistics.donationRequests.pending
                  )}{" "}
                  Pending
                </span>

                <span className="rounded-[5px] bg-[#F0FDF4] px-3 py-1.5 text-xs font-semibold text-[#15803D]">
                  {numberFormatter.format(
                    statistics.donationRequests.done
                  )}{" "}
                  Done
                </span>
              </div>
            </article>
          </div>

          {statistics.donationTrend && (
            <DonationTrendChart trend={statistics.donationTrend} />
          )}

          {/* Donation Request Status Chart */}
          <article className={`${cardStyles} mt-6`}>
            <div className="mb-8 flex items-start gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
                <BarChart3 className="size-5 text-[#B91C1C]" />
              </div>

              <div className="min-w-0">
                <h3 className="text-lg font-extrabold text-[#1F2937]">
                  Donation Request Overview
                </h3>

                <p className="mt-2 text-sm leading-6 text-[#64748B]">
                  Distribution of blood donation requests
                  by their current status.
                </p>
              </div>
            </div>

            {statistics.donationRequests.total === 0 && (
              <p className="mb-6 rounded-[6px] bg-[#FFF7F5] px-4 py-3 text-sm text-[#64748B]">
                No donation requests have been submitted yet.
              </p>
            )}

            <div className="space-y-6">
              {requestStatuses.map((status) => {
                const percentage =
                  statistics.donationRequests.total > 0
                    ? (
                        status.count /
                        statistics.donationRequests.total
                      ) * 100
                    : 0;

                return (
                  <div key={status.label}>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="size-2.5 rounded-full"
                          style={{
                            backgroundColor: status.color,
                          }}
                        />

                        <span className="text-sm font-semibold text-[#1F2937]">
                          {status.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs text-[#64748B]">
                          {percentage.toFixed(1)}%
                        </span>

                        <span
                          className="min-w-10 rounded-[5px] px-3 py-1.5 text-center text-xs font-bold"
                          style={{
                            backgroundColor:
                              status.background,
                            color: status.textColor,
                          }}
                        >
                          {numberFormatter.format(
                            status.count
                          )}
                        </span>
                      </div>
                    </div>

                    <div
                      role="progressbar"
                      aria-label={`${status.label} donation requests`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Number(
                        percentage.toFixed(1)
                      )}
                      aria-valuetext={`${status.count} requests, ${percentage.toFixed(1)} percent`}
                      className="h-3 overflow-hidden rounded-full bg-[#F1F5F9]"
                    >
                      <div
                        className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: status.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0E5E2] pt-5">
              <p className="text-sm font-semibold text-[#64748B]">
                Total Donation Requests
              </p>

              <p className="text-lg font-extrabold text-[#1F2937]">
                {numberFormatter.format(
                  statistics.donationRequests.total
                )}
              </p>
            </div>
          </article>
        </>
      ) : null}
    </section>
  );
}
