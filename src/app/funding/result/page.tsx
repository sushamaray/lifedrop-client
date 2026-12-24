"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  useRouter,
  useSearchParams,
} from "next/navigation";

import {
  CheckCircle2,
  XCircle,
  Clock3,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  ArrowLeft,
  HeartHandshake,
} from "lucide-react";

import { useSession } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/authenticated-api";

type FundingStatus =
  | "pending"
  | "paid"
  | "failed"
  | "canceled";

interface StatusResponse {
  success: boolean;
  message?: string;
  data?: {
    transactionId: string;
    status: FundingStatus;
  };
}

const VALID_STATUSES: FundingStatus[] = [
  "pending",
  "paid",
  "failed",
  "canceled",
];

const primaryButton =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[6px] bg-[#B91C1C] px-5 text-sm font-bold text-white transition-colors hover:bg-[#991B1B]";

const secondaryButton =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[6px] border border-[#EADAD7] bg-white px-5 text-sm font-semibold text-[#1F2937] hover:bg-[#FFF0EE] disabled:opacity-50";

function LoadingResult() {
  return (
    <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
      <div role="status" className="text-center">
        <LoaderCircle className="mx-auto size-9 animate-spin text-[#B91C1C]" />

        <p className="mt-4 text-sm text-[#64748B]">
          Verifying payment status...
        </p>
      </div>
    </main>
  );
}

function FundingResultContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const transactionId =
    searchParams.get("transactionId") || "";

  const callbackResult =
    searchParams.get("result") || "";

  const isValidTransaction =
    /^LD-[a-f0-9]{24}$/.test(transactionId);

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

  const [status, setStatus] =
    useState<FundingStatus | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] = useState("");

  const controllerRef =
    useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isPending && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isPending, isAuthenticated, router]);

  const verifyStatus = useCallback(async () => {
    if (!canAccess || !isValidTransaction) {
      return;
    }

    controllerRef.current?.abort();

    const controller = new AbortController();

    controllerRef.current = controller;

    setIsLoading(true);
    setStatus(null);
    setError("");

    try {
      const response = await authenticatedFetch(
        `/api/fundings/status/${encodeURIComponent(
          transactionId
        )}`,
        {
          method: "GET",
          signal: controller.signal,
        }
      );

      const result =
        (await response.json()) as StatusResponse;

      if (!response.ok || result.success !== true) {
        throw new Error(
          result.message ||
            "Unable to verify payment status."
        );
      }

      if (
        !result.data ||
        result.data.transactionId !== transactionId ||
        !VALID_STATUSES.includes(result.data.status)
      ) {
        throw new Error(
          "Invalid payment status response."
        );
      }

      if (!controller.signal.aborted) {
        setStatus(result.data.status);
      }
    } catch (caughtError) {
      if (controller.signal.aborted) {
        return;
      }

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to verify payment status."
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [
    canAccess,
    isValidTransaction,
    transactionId,
  ]);

  useEffect(() => {
    if (!canAccess || !isValidTransaction) {
      return;
    }

    void verifyStatus();

    return () => {
      controllerRef.current?.abort();
    };
  }, [
    canAccess,
    isValidTransaction,
    userId,
    verifyStatus,
  ]);

  if (isPending || !isAuthenticated) {
    return <LoadingResult />;
  }

  let title = "";
  let description = "";

  let StatusIcon = Clock3;

  let iconStyle =
    "bg-[#FFFBEB] text-[#B45309]";

  if (!canAccess) {
    title = "Access Restricted";

    description =
      "An active account is required to view payment information.";

    StatusIcon = AlertCircle;

    iconStyle = "bg-[#FFF0EE] text-[#B91C1C]";
  } else if (!isValidTransaction) {
    title = "Invalid Transaction";

    description =
      "The payment transaction reference is missing or invalid.";

    StatusIcon = AlertCircle;

    iconStyle = "bg-[#FFF0EE] text-[#B91C1C]";
  } else if (isLoading) {
    return <LoadingResult />;
  } else if (error) {
    title = "Verification Unavailable";

    description = error;

    StatusIcon = AlertCircle;

    iconStyle = "bg-[#FFF0EE] text-[#B91C1C]";
  } else if (status === "paid") {
    title = "Payment Successful";

    description =
      "Thank you for supporting LifeDrop. Your contribution has been verified and added to the funding history.";

    StatusIcon = CheckCircle2;

    iconStyle = "bg-[#EFF8F2] text-[#237347]";
  } else if (status === "failed") {
    title = "Payment Failed";

    description =
      "Your payment was not completed. No contribution has been credited for this transaction.";

    StatusIcon = XCircle;

    iconStyle = "bg-[#FFF0EE] text-[#B91C1C]";
  } else if (status === "canceled") {
    title = "Payment Canceled";

    description =
      "This transaction has been canceled. No contribution has been credited.";
  } else {
    title = "Payment Pending Verification";

    if (callbackResult === "failed") {
      description =
        "The payment return indicates a failure, but the final payment status has not been verified. Please check the status again before making another payment.";
    } else if (callbackResult === "canceled") {
      description =
        "The payment return indicates cancellation, but the final payment status has not been verified. Please check the status again before making another payment.";
    } else {
      description =
        "Your payment has not yet been confirmed. If you have completed payment, please check the status again. Do not pay twice for the same contribution.";
    }
  }

  return (
    <main className="flex flex-1 items-center bg-[#FFF7F5] py-12 md:py-20">
      <div className="lifedrop-container">
        <div className="mx-auto max-w-xl rounded-[10px] border border-[#EADAD7] bg-white p-6 text-center shadow-sm sm:p-10">

          <div
            className={`mx-auto flex size-20 items-center justify-center rounded-full ${iconStyle}`}
          >
            <StatusIcon className="size-10" />
          </div>

          <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-[#1F2937] sm:text-3xl">
            {title}
          </h1>

          <p className="mt-4 text-sm leading-7 text-[#64748B]">
            {description}
          </p>

          {canAccess && isValidTransaction && (
            <div className="mt-6 rounded-[7px] border border-[#EADAD7] bg-[#FFFBFA] p-4">
              <p className="text-xs font-semibold text-[#64748B]">
                Transaction Reference
              </p>

              <p className="mt-2 break-all font-mono text-xs font-semibold text-[#1F2937] sm:text-sm">
                {transactionId}
              </p>
            </div>
          )}

          {status === "paid" && (
            <div className="mt-5 flex items-center justify-center gap-2 text-sm font-semibold text-[#237347]">
              <HeartHandshake className="size-5" />
              Thank you for making a difference.
            </div>
          )}

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Link
              href="/funding"
              className={primaryButton}
            >
              <ArrowLeft className="size-4" />
              Back to Funding
            </Link>

            {canAccess &&
            isValidTransaction &&
            (status === "pending" || error) ? (
              <button
                type="button"
                onClick={() => void verifyStatus()}
                disabled={isLoading}
                className={secondaryButton}
              >
                <RefreshCw className="size-4" />
                Check Status
              </button>
            ) : (
              <Link
                href="/"
                className={secondaryButton}
              >
                Back to Home
              </Link>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function FundingResultPage() {
  return (
    <Suspense fallback={<LoadingResult />}>
      <FundingResultContent />
    </Suspense>
  );
}