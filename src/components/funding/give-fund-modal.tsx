"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  HeartHandshake,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  ArrowRight,
  X,
} from "lucide-react";

import {
  authenticatedFetch,
} from "@/lib/authenticated-api";

interface GiveFundModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  userEmail: string;
}

interface FundingInitResponse {
  success: boolean;
  message?: string;
  data?: {
    transactionId: string;
    gatewayUrl: string;
  };
}

const MIN_AMOUNT = 10;
const MAX_AMOUNT = 100000;

const PRESET_AMOUNTS = [
  100,
  200,
  500,
  1000,
];

const inputClassName =
  "min-h-12 w-full rounded-[6px] border border-[#EADAD7] bg-white px-4 font-sans text-sm text-[#1F2937] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/10 disabled:cursor-not-allowed disabled:bg-[#F8FAFC]";

const labelClassName =
  "mb-2 block text-sm font-semibold text-[#1F2937]";

function normalizePhone(value: string): string {
  let phone = value
    .trim()
    .replace(/[\s-]/g, "");

  if (phone.startsWith("+880")) {
    phone = `0${phone.slice(4)}`;
  } else if (phone.startsWith("880")) {
    phone = `0${phone.slice(3)}`;
  }

  return phone;
}

function validateGatewayUrl(value: string): URL {
  const url = new URL(value);

  const hostname = url.hostname.toLowerCase();

  const isSSLCommerz =
    hostname === "sslcommerz.com" ||
    hostname.endsWith(".sslcommerz.com");

  if (
    url.protocol !== "https:" ||
    !isSSLCommerz ||
    url.username ||
    url.password ||
    url.port
  ) {
    throw new Error(
      "Invalid payment gateway URL."
    );
  }

  return url;
}

export default function GiveFundModal({
  isOpen,
  onClose,
  userName,
  userEmail,
}: GiveFundModalProps) {
  const dialogRef =
    useRef<HTMLDialogElement | null>(null);

  const amountInputRef =
    useRef<HTMLInputElement | null>(null);

  const previousFocusRef =
    useRef<HTMLElement | null>(null);

  const submitLock = useRef(false);

  const titleId = useId();
  const descriptionId = useId();

  const [amount, setAmount] = useState("");

  const [phone, setPhone] = useState("");

  const [error, setError] = useState("");

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (isOpen && !dialog.open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

      dialog.showModal();

      amountInputRef.current?.focus();
    }

    if (!isOpen && dialog.open) {
      dialog.close();

      if (previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus();
      }

      previousFocusRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, [isOpen]);

  function handleClose() {
    if (submitLock.current) {
      return;
    }

    setAmount("");
    setPhone("");
    setError("");

    onClose();
  }

  function selectAmount(value: number) {
    if (submitLock.current) {
      return;
    }

    setAmount(String(value));
    setError("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submitLock.current) {
      return;
    }

    setError("");

    const cleanAmount = amount.trim();

    if (!/^\d+(\.\d{1,2})?$/.test(cleanAmount)) {
      setError(
        "Please enter a valid amount with at most two decimal places."
      );

      return;
    }

    const numericAmount = Number(cleanAmount);

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount < MIN_AMOUNT ||
      numericAmount > MAX_AMOUNT
    ) {
      setError(
        "Funding amount must be between BDT 10 and BDT 100,000."
      );

      return;
    }

    const normalizedPhone = normalizePhone(phone);

    if (
      phone.length > 30 ||
      !/^01[3-9]\d{8}$/.test(normalizedPhone)
    ) {
      setError(
        "Please enter a valid Bangladeshi mobile number."
      );

      return;
    }

    submitLock.current = true;

    setIsSubmitting(true);

    let redirectStarted = false;

    try {
      const response = await authenticatedFetch(
        "/api/fundings/init",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            amount: numericAmount,
            phone: normalizedPhone,
          }),
        }
      );

      const result =
        (await response.json()) as FundingInitResponse;

      if (!response.ok || result.success !== true) {
        throw new Error(
          result.message ||
            "Unable to create payment session."
        );
      }

      if (
        !result.data ||
        typeof result.data.transactionId !== "string" ||
        !/^LD-[a-f0-9]{24}$/.test(
          result.data.transactionId
        ) ||
        typeof result.data.gatewayUrl !== "string"
      ) {
        throw new Error(
          "Invalid payment session response."
        );
      }

      const gatewayUrl = validateGatewayUrl(
        result.data.gatewayUrl
      );

      window.location.assign(gatewayUrl.href);

      redirectStarted = true;
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to initiate payment. Please try again."
      );
    } finally {
      if (!redirectStarted) {
        submitLock.current = false;

        setIsSubmitting(false);
      }
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-busy={isSubmitting}
      onCancel={(event) => {
        event.preventDefault();

        handleClose();
      }}
      className="
        fixed inset-0 m-auto
        max-h-[90dvh]
        w-[calc(100%-2rem)]
        max-w-[520px]
        overflow-y-auto
        rounded-[12px]
        border border-[#EADAD7]
        bg-white p-0
        shadow-[0_24px_80px_rgba(0,0,0,0.18)]
        backdrop:bg-black/50
        backdrop:backdrop-blur-[2px]
      "
    >
      <div className="p-6 sm:p-8">

        {/* Modal Header */}

        <div className="flex items-start justify-between gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-[10px] bg-[#FFF0EE]">
            <HeartHandshake
              className="size-7 text-[#B91C1C]"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            aria-label="Close funding form"
            disabled={isSubmitting}
            onClick={handleClose}
            className="flex size-9 items-center justify-center rounded-[6px] text-[#64748B] transition-colors hover:bg-[#FFF0EE] hover:text-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X className="size-5" />
          </button>
        </div>

        <h2
          id={titleId}
          className="mt-5 text-2xl font-extrabold tracking-tight text-[#1F2937]"
        >
          Give Fund
        </h2>

        <p
          id={descriptionId}
          className="mt-3 text-sm leading-7 text-[#64748B]"
        >
          Support the LifeDrop community with a
          financial contribution. Every contribution
          helps us continue our mission.
        </p>

        {/* Funding Form */}

        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-5"
        >

          {/* Account Information */}

          <div className="rounded-[7px] border border-[#EADAD7] bg-[#FFFBFA] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Contributing as
            </p>

            <p className="mt-2 break-words text-sm font-bold text-[#1F2937]">
              {userName}
            </p>

            <p className="mt-1 break-all text-xs text-[#64748B]">
              {userEmail}
            </p>
          </div>

          {/* Preset Amounts */}

          <div>
            <p className={labelClassName}>
              Suggested Amounts
            </p>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PRESET_AMOUNTS.map((value) => {
                const isSelected =
                  Number(amount) === value;

                return (
                  <button
                    key={value}
                    type="button"
                    disabled={isSubmitting}
                    aria-pressed={isSelected}
                    onClick={() =>
                      selectAmount(value)
                    }
                    className={`
                      min-h-11 rounded-[6px]
                      border px-3 text-sm font-bold
                      transition-colors
                      disabled:cursor-not-allowed
                      disabled:opacity-60
                      ${
                        isSelected
                          ? "border-[#B91C1C] bg-[#FFF0EE] text-[#B91C1C]"
                          : "border-[#EADAD7] bg-white text-[#1F2937] hover:bg-[#FFF7F5]"
                      }
                    `}
                  >
                    ৳{value.toLocaleString("en-BD")}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Amount */}

          <div>
            <label
              htmlFor={`${titleId}-amount`}
              className={labelClassName}
            >
              Funding Amount (BDT)

              <span className="ml-1 text-[#B91C1C]">
                *
              </span>
            </label>

            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-[#64748B]">
                ৳
              </span>

              <input
                ref={amountInputRef}
                id={`${titleId}-amount`}
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setError("");
                }}
                placeholder="Enter amount"
                maxLength={12}
                required
                disabled={isSubmitting}
                className={`${inputClassName} pl-10`}
              />
            </div>

            <p className="mt-2 text-xs leading-5 text-[#64748B]">
              Minimum ৳10 and maximum ৳100,000.
            </p>
          </div>

          {/* Phone Number */}

          <div>
            <label
              htmlFor={`${titleId}-phone`}
              className={labelClassName}
            >
              Mobile Number

              <span className="ml-1 text-[#B91C1C]">
                *
              </span>
            </label>

            <input
              id={`${titleId}-phone`}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                setError("");
              }}
              placeholder="01XXXXXXXXX"
              maxLength={30}
              required
              disabled={isSubmitting}
              className={inputClassName}
            />

            <p className="mt-2 text-xs leading-5 text-[#64748B]">
              Required by the payment gateway to
              process your contribution.
            </p>
          </div>

          {/* Secure Payment Notice */}

          <div className="flex items-start gap-3 rounded-[7px] border border-[#D4E9DD] bg-[#EFF8F2] p-4">
            <ShieldCheck
              className="mt-0.5 size-5 shrink-0 text-[#237347]"
              aria-hidden="true"
            />

            <div>
              <p className="text-sm font-bold text-[#237347]">
                Secure Payment
              </p>

              <p className="mt-1 text-xs leading-6 text-[#41634E]">
                You will be redirected to SSLCommerz
                to complete your payment. LifeDrop
                does not collect your card details.
              </p>
            </div>
          </div>

          {/* Error Message */}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-[7px] border border-[#F1CBC7] bg-[#FFF0EE] p-4"
            >
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-[#B91C1C]" />

              <p className="text-sm leading-6 text-[#B91C1C]">
                {error}
              </p>
            </div>
          )}

          {/* Action Buttons */}

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="inline-flex min-h-12 items-center justify-center rounded-[6px] border border-[#EADAD7] bg-white px-4 text-sm font-bold text-[#1F2937] transition-colors hover:bg-[#FFF7F5] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[6px] bg-[#B91C1C] px-4 text-sm font-bold text-white transition-colors hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle className="size-4 shrink-0 animate-spin" />

                  Redirecting...
                </>
              ) : (
                <>
                  Proceed to Pay

                  <ArrowRight className="size-4 shrink-0" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}