
"use client";

import {
  DistrictSelect,
  UpazilaSelect,
} from "@/components/shared/location-select";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/lib/auth-client";
import {
  ApiRequestError,
  authenticatedFetch,
} from "@/lib/authenticated-api";

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock3,
  Droplets,
  Hospital,
  LoaderCircle,
  LockKeyhole,
  Mail,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  UserRound,
} from "lucide-react";

const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

interface RequestForm {
  recipientName: string;
  bloodGroup: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
}

const initialForm: RequestForm = {
  recipientName: "",
  bloodGroup: "",
  recipientDistrict: "",
  recipientUpazila: "",
  hospitalName: "",
  fullAddress: "",
  donationDate: "",
  donationTime: "",
  requestMessage: "",
};

const labelStyles =
  "mb-2 block text-sm font-semibold text-[#1F2937]";

const inputStyles =
  "h-12 w-full rounded-[6px] border border-[#EADAD7] bg-white px-4 text-sm text-[#1F2937] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/10";

function FormField({
  id,
  label,
  icon: Icon,
  children,
}: {
  id: string;
  label: string;
  icon: typeof UserRound;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={labelStyles}>
        <span className="inline-flex items-center gap-2">
          <Icon className="size-4 text-[#B91C1C]" />
          {label}
        </span>
      </label>
      {children}
    </div>
  );
}

export default function CreateDonationRequestPage() {
  const router = useRouter();

  const { data: session, isPending } = useSession();

  const [form, setForm] = useState<RequestForm>(
    initialForm
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const user = session?.user;

  const isAllowed =
    Boolean(session?.session && user) &&
    user?.role === "donor" &&
    user?.status === "active";

  function updateField(
    field: keyof RequestForm,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
      ...(field === "recipientDistrict"
        ? { recipientUpazila: "" }
        : {}),
    }));

    setError("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isSubmitting || !isAllowed) {
      return;
    }

    setError("");

    const payload = {
      recipientName: form.recipientName.trim(),
      bloodGroup: form.bloodGroup,
      recipientDistrict: form.recipientDistrict.trim(),
      recipientUpazila: form.recipientUpazila.trim(),
      hospitalName: form.hospitalName.trim(),
      fullAddress: form.fullAddress.trim(),
      donationDate: form.donationDate,
      donationTime: form.donationTime,
      requestMessage: form.requestMessage.trim(),
    };

    if (Object.values(payload).some((value) => !value)) {
      setError("Please fill in all required fields.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await authenticatedFetch(
        "/api/donation-requests",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json().catch(
        () => null
      );

      if (!response.ok || !result?.success) {
        let message =
          result?.message ||
          "Unable to create donation request.";

        if (response.status === 401) {
          message =
            "Your session has expired. Please sign in again.";
        } else if (response.status === 403) {
          message =
            "Your account is not permitted to create requests.";
        } else if (
          result?.errors &&
          typeof result.errors === "object"
        ) {
          const messages = Object.values(
            result.errors as Record<string, unknown>
          ).filter(
            (value): value is string =>
              typeof value === "string"
          );

          if (messages.length > 0) {
            message = messages.join(" ");
          }
        }

        throw new ApiRequestError(
          message,
          response.status
        );
      }

      router.push("/dashboard/my-donation-requests");
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isPending) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
        <LoaderCircle className="size-9 animate-spin text-[#B91C1C]" />
      </main>
    );
  }

  if (!session?.session || !user) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5] px-4">
        <div className="w-full max-w-md rounded-[9px] border border-[#EADAD7] bg-white p-8 text-center">
          <ShieldCheck className="mx-auto size-11 text-[#B91C1C]" />

          <h1 className="mt-5 text-xl font-bold text-[#1F2937]">
            Sign In Required
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#64748B]">
            Please sign in to create a donation request.
          </p>

          <Link
            href="/login"
            className="mt-6 inline-flex min-h-11 items-center rounded-[5px] bg-[#B91C1C] px-6 text-sm font-bold text-white"
          >
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  if (!isAllowed) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5] px-4">
        <div className="w-full max-w-md rounded-[9px] border border-[#EADAD7] bg-white p-8 text-center">
          <ShieldCheck className="mx-auto size-11 text-[#B91C1C]" />

          <h1 className="mt-5 text-xl font-bold text-[#1F2937]">
            Access Restricted
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#64748B]">
            Only active donor accounts can create
            donation requests.
          </p>

          <Link
            href="/dashboard"
            className="mt-6 inline-flex min-h-11 items-center rounded-[5px] bg-[#B91C1C] px-6 text-sm font-bold text-white"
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
          href="/dashboard/my-donation-requests"
          className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-5 text-sm font-semibold text-[#1F2937] hover:bg-[#FFF0EE]"
        >
          <ArrowLeft className="size-4" />
          Back to My Requests
        </Link>

        <div className="mx-auto mt-10 max-w-4xl">
          <div className="mb-9">
            <span className="inline-flex rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 text-xs font-bold tracking-wider text-[#B91C1C]">
              DONOR WORKSPACE
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
              Create Donation{" "}
              <span className="text-[#B91C1C]">
                Request.
              </span>
            </h1>

            <p className="mt-4 text-sm leading-7 text-[#64748B] sm:text-base">
              Provide accurate information so potential
              blood donors can understand where and when
              help is needed.
            </p>
          </div>

          <div className="overflow-hidden rounded-[10px] border border-[#EADAD7] bg-white shadow-[0_12px_40px_rgba(31,41,55,0.04)]">
            <div className="flex items-center gap-3 border-b border-[#F0E5E2] p-6 sm:p-8">
              <span className="flex size-11 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
                <Droplets className="size-6 text-[#B91C1C]" />
              </span>

              <div>
                <h2 className="text-lg font-bold text-[#1F2937]">
                  Donation Information
                </h2>

                <p className="mt-1 text-xs text-[#64748B]">
                  All fields are required.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-6 p-6 sm:p-8"
            >
              {/* Readonly Requester Information */}
              <div className="space-y-4 rounded-[8px] border border-[#EADAD7] bg-[#FFFDFC] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#1F2937]">
                    Requester Information
                  </h3>

                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                    <LockKeyhole className="size-3.5" />
                    Read only
                  </span>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField
                    id="requester-name"
                    label="Requester Name"
                    icon={UserRound}
                  >
                    <input
                      id="requester-name"
                      type="text"
                      value={user.name}
                      readOnly
                      className={`${inputStyles} cursor-default bg-[#F8F5F4] text-[#64748B]`}
                    />
                  </FormField>

                  <FormField
                    id="requester-email"
                    label="Requester Email"
                    icon={Mail}
                  >
                    <input
                      id="requester-email"
                      type="email"
                      value={user.email}
                      readOnly
                      className={`${inputStyles} cursor-default bg-[#F8F5F4] text-[#64748B]`}
                    />
                  </FormField>
                </div>

                <p className="text-xs leading-6 text-[#64748B]">
                  These details are automatically taken from your account.
                </p>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <FormField
                  id="recipient-name"
                  label="Recipient Name"
                  icon={UserRound}
                >
                  <input
                    id="recipient-name"
                    required
                    maxLength={100}
                    value={form.recipientName}
                    onChange={(event) =>
                      updateField(
                        "recipientName",
                        event.target.value
                      )
                    }
                    placeholder="Full name of the recipient"
                    className={inputStyles}
                  />
                </FormField>

                <FormField
                  id="blood-group"
                  label="Blood Group"
                  icon={Droplets}
                >
                  <select
                    id="blood-group"
                    required
                    value={form.bloodGroup}
                    onChange={(event) =>
                      updateField(
                        "bloodGroup",
                        event.target.value
                      )
                    }
                    className={inputStyles}
                  >
                    <option value="">
                      Select blood group
                    </option>

                    {BLOOD_GROUPS.map((group) => (
                      <option key={group} value={group}>
                        {group}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField
                  id="recipient-district"
                  label="Recipient District"
                  icon={MapPin}
                >
                  <DistrictSelect
                    id="recipient-district"
                    value={form.recipientDistrict}
                    onChange={(value) => updateField("recipientDistrict", value)}
                    required
                    disabled={isSubmitting}
                    className={inputStyles}
                  />
                </FormField>

                <FormField
                  id="recipient-upazila"
                  label="Recipient Upazila"
                  icon={MapPin}
                >
                  <UpazilaSelect
                    id="recipient-upazila"
                    value={form.recipientUpazila}
                    onChange={(value) => updateField("recipientUpazila", value)}
                    district={form.recipientDistrict}
                    required
                    disabled={isSubmitting}
                    className={inputStyles}
                  />
                </FormField>

                {/* Hospital occupies a full row */}
                <div className="sm:col-span-2">
                  <FormField
                    id="hospital-name"
                    label="Hospital Name"
                    icon={Hospital}
                  >
                    <input
                      id="hospital-name"
                      required
                      maxLength={200}
                      value={form.hospitalName}
                      onChange={(event) =>
                        updateField(
                          "hospitalName",
                          event.target.value
                        )
                      }
                      placeholder="Hospital or clinic name"
                      className={inputStyles}
                    />
                  </FormField>
                </div>

                {/* Date and Time are side by side */}
                <FormField
                  id="donation-date"
                  label="Donation Date"
                  icon={CalendarDays}
                >
                  <input
                    id="donation-date"
                    type="date"
                    required
                    value={form.donationDate}
                    onChange={(event) =>
                      updateField(
                        "donationDate",
                        event.target.value
                      )
                    }
                    className={inputStyles}
                  />
                </FormField>

                <FormField
                  id="donation-time"
                  label="Donation Time"
                  icon={Clock3}
                >
                  <input
                    id="donation-time"
                    type="time"
                    required
                    value={form.donationTime}
                    onChange={(event) =>
                      updateField(
                        "donationTime",
                        event.target.value
                      )
                    }
                    className={inputStyles}
                  />
                </FormField>
              </div>

              <FormField
                id="full-address"
                label="Full Donation Address"
                icon={MapPin}
              >
                <textarea
                  id="full-address"
                  required
                  rows={3}
                  maxLength={500}
                  value={form.fullAddress}
                  onChange={(event) =>
                    updateField(
                      "fullAddress",
                      event.target.value
                    )
                  }
                  placeholder="Hospital address, road, area and other details"
                  className={`${inputStyles} h-auto min-h-24 resize-y py-3`}
                />
              </FormField>

              <FormField
                id="request-message"
                label="Request Message"
                icon={MessageSquareText}
              >
                <textarea
                  id="request-message"
                  required
                  rows={4}
                  maxLength={2000}
                  value={form.requestMessage}
                  onChange={(event) =>
                    updateField(
                      "requestMessage",
                      event.target.value
                    )
                  }
                  placeholder="Describe the blood donation request"
                  className={`${inputStyles} h-auto min-h-30 resize-y py-3`}
                />
              </FormField>

              {error && (
                <div
                  role="alert"
                  className="rounded-[6px] border border-[#F1CBC7] bg-[#FFF7F5] px-4 py-3 text-sm leading-6 text-[#B91C1C]"
                >
                  {error}
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-[#F0E5E2] pt-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-md text-xs leading-6 text-[#64748B]">
                  Requests are created with Pending status.
                  Your account identity is verified by LifeDrop.
                  Only include information appropriate to share
                  with potential donors.
                </p>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-7 text-sm font-bold text-white transition-colors hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <LoaderCircle className="size-4 animate-spin" />
                      Creating Request...
                    </>
                  ) : (
                    <>
                      Create Request
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}